using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace Mobix.Tests
{
    public class SalesFlowTests : IClassFixture<ApiFixture>
    {
        private readonly ApiFixture _api;

        public SalesFlowTests(ApiFixture api)
        {
            _api = api;
        }

        private static Task<HttpResponseMessage> AddToCart(HttpClient client, int productVariantId, int quantity) =>
            client.PostAsJsonAsync("/api/Cart/items", new { productVariantId, quantity });

        private Task<HttpResponseMessage> Checkout(HttpClient client) =>
            client.PostAsJsonAsync("/api/Order/checkout", new { branchId = _api.BranchId, shippingAddress = "Home" });

        private static Task<HttpResponseMessage> Sell(HttpClient client, int productVariantId, int quantity) =>
            client.PostAsJsonAsync("/api/Order/in-store", new { items = new[] { new { productVariantId, quantity } } });

        private static async Task<JsonElement> Json(HttpResponseMessage response) =>
            await response.Content.ReadFromJsonAsync<JsonElement>();

        private static async Task<JsonElement> Get(HttpClient client, string url) =>
            await client.GetFromJsonAsync<JsonElement>(url);

        private async Task<(HttpClient Client, int OrderId, int ProductId)> OnlineOrder(decimal price, int stock, int quantity)
        {
            var (productId, variantId, _) = await _api.NewVariant(price, stock);
            var (client, _) = await _api.NewCustomer();
            (await AddToCart(client, variantId, quantity)).EnsureSuccessStatusCode();

            var response = await Checkout(client);
            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            return (client, (await Json(response)).GetProperty("id").GetInt32(), productId);
        }

        [Fact]
        public async Task Adding_the_same_variant_increases_its_quantity()
        {
            var (_, variantId, _) = await _api.NewVariant(100, 10);
            var (client, _) = await _api.NewCustomer();

            await AddToCart(client, variantId, 2);
            var cart = await Json(await AddToCart(client, variantId, 3));

            var item = Assert.Single(cart.GetProperty("items").EnumerateArray());
            Assert.Equal(5, item.GetProperty("quantity").GetInt32());
            Assert.Equal(500, cart.GetProperty("totalAmount").GetDecimal());
        }

        [Fact]
        public async Task Simultaneous_adds_keep_one_cart_and_lose_nothing()
        {
            var (_, variantId, _) = await _api.NewVariant(100, 10);
            var (client, _) = await _api.NewCustomer();

            var responses = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ => AddToCart(client, variantId, 1)));

            Assert.All(responses, r => Assert.Equal(HttpStatusCode.OK, r.StatusCode));
            var cart = await Get(client, "/api/Cart");
            Assert.Equal(8, Assert.Single(cart.GetProperty("items").EnumerateArray()).GetProperty("quantity").GetInt32());
        }

        [Fact]
        public async Task Online_order_uses_server_prices_takes_stock_and_completes_the_cart()
        {
            var (productId, variantId, _) = await _api.NewVariant(250.50m, 10);
            var (client, customerId) = await _api.NewCustomer();
            var oldCart = (await Json(await AddToCart(client, variantId, 4))).GetProperty("id").GetInt32();

            // Prices sent by the client are ignored
            var response = await client.PostAsJsonAsync("/api/Order/checkout",
                new { branchId = _api.BranchId, shippingAddress = "Home", totalAmount = 1, unitPrice = 1 });

            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            var order = await Json(response);
            Assert.Equal(1002m, order.GetProperty("totalAmount").GetDecimal());
            Assert.Equal(250.50m, order.GetProperty("orderItems")[0].GetProperty("unitPrice").GetDecimal());
            Assert.Equal(customerId, order.GetProperty("customerId").GetString());
            Assert.Equal(JsonValueKind.Null, order.GetProperty("employeeId").ValueKind);
            Assert.Equal("Pending", order.GetProperty("status").GetString());
            Assert.Equal(6, await _api.StockOf(productId));

            var newCart = await Get(client, "/api/Cart");
            Assert.NotEqual(oldCart, newCart.GetProperty("id").GetInt32());
            Assert.Empty(newCart.GetProperty("items").EnumerateArray());
        }

        [Fact]
        public async Task Online_order_needs_a_shipping_address_and_items()
        {
            var (client, _) = await _api.NewCustomer();

            var noAddress = await client.PostAsJsonAsync("/api/Order/checkout", new { branchId = _api.BranchId });
            var emptyCart = await Checkout(client);

            Assert.Equal(HttpStatusCode.BadRequest, noAddress.StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, emptyCart.StatusCode);
        }

        [Fact]
        public async Task In_store_sale_needs_no_customer_or_address()
        {
            var (productId, variantId, _) = await _api.NewVariant(300, 5);

            var response = await Sell(_api.Manager, variantId, 2);

            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            var order = await Json(response);
            Assert.NotEqual(JsonValueKind.Null, order.GetProperty("employeeId").ValueKind);
            Assert.Equal(JsonValueKind.Null, order.GetProperty("customerId").ValueKind);
            Assert.Equal(JsonValueKind.Null, order.GetProperty("shippingAddress").ValueKind);
            Assert.Equal("Delivered", order.GetProperty("status").GetString());
            Assert.Equal(600, order.GetProperty("totalAmount").GetDecimal());
            Assert.Equal(3, await _api.StockOf(productId));
        }

        [Fact]
        public async Task In_store_sale_is_refused_for_another_branch_bad_quantities_and_customers()
        {
            var (_, variantId, _) = await _api.NewVariant(300, 5);
            var items = new[] { new { productVariantId = variantId, quantity = 1 } };

            var otherBranch = await _api.Manager.PostAsJsonAsync("/api/Order/in-store", new { branchId = _api.OtherBranchId, items });
            var zero = await Sell(_api.Manager, variantId, 0);
            var nothing = await _api.Manager.PostAsJsonAsync("/api/Order/in-store", new { items = Array.Empty<object>() });
            var customer = await Sell((await _api.NewCustomer()).Client, variantId, 1);
            var anonymous = await Sell(_api.CreateClient(), variantId, 1);

            Assert.Equal(HttpStatusCode.Forbidden, otherBranch.StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, zero.StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, nothing.StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, customer.StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        }

        [Fact]
        public async Task Insufficient_stock_rolls_the_whole_order_back()
        {
            var plenty = await _api.NewVariant(10, 10);
            var scarce = await _api.NewVariant(10, 1);
            var (client, _) = await _api.NewCustomer();
            await AddToCart(client, plenty.VariantId, 5);
            var cart = (await Json(await AddToCart(client, scarce.VariantId, 2))).GetProperty("id").GetInt32();

            var response = await Checkout(client);

            Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
            Assert.Equal(10, await _api.StockOf(plenty.ProductId));
            Assert.Equal(1, await _api.StockOf(scarce.ProductId));
            Assert.Empty((await Get(client, "/api/Order/my-orders")).EnumerateArray());
            var after = await Get(client, "/api/Cart");
            Assert.Equal(cart, after.GetProperty("id").GetInt32());
            Assert.Equal(2, after.GetProperty("items").GetArrayLength());
        }

        [Fact]
        public async Task Simultaneous_sales_cannot_oversell()
        {
            var (productId, variantId, _) = await _api.NewVariant(10, 5);

            var responses = await Task.WhenAll(Enumerable.Range(0, 12).Select(_ => Sell(_api.Manager, variantId, 1)));

            Assert.Equal(5, responses.Count(r => r.StatusCode == HttpStatusCode.Created));
            Assert.Equal(7, responses.Count(r => r.StatusCode == HttpStatusCode.Conflict));
            Assert.Equal(0, await _api.StockOf(productId));
        }

        [Fact]
        public async Task Simultaneous_checkouts_of_one_cart_make_one_order()
        {
            var (productId, variantId, _) = await _api.NewVariant(10, 10);
            var (client, _) = await _api.NewCustomer();
            await AddToCart(client, variantId, 2);

            var responses = await Task.WhenAll(Enumerable.Range(0, 4).Select(_ => Checkout(client)));

            Assert.Equal(1, responses.Count(r => r.StatusCode == HttpStatusCode.Created));
            Assert.Equal(8, await _api.StockOf(productId));
        }

        [Fact]
        public async Task Cancelling_restores_stock_exactly_once()
        {
            var (client, orderId, productId) = await OnlineOrder(10, 10, 4);

            var responses = await Task.WhenAll(Enumerable.Range(0, 5)
                .Select(_ => client.PatchAsync($"/api/Order/{orderId}/cancel", null)));
            var again = await _api.Manager.PatchAsJsonAsync($"/api/Order/{orderId}/status", new { status = "Cancelled" });

            Assert.Equal(1, responses.Count(r => r.StatusCode == HttpStatusCode.NoContent));
            Assert.Equal(HttpStatusCode.Conflict, again.StatusCode);
            Assert.Equal(10, await _api.StockOf(productId));
        }

        [Fact]
        public async Task Rejecting_restores_stock_and_confirming_does_not_take_it_twice()
        {
            var confirmed = await OnlineOrder(10, 10, 4);
            var rejected = await OnlineOrder(10, 10, 4);

            await _api.Manager.PatchAsJsonAsync($"/api/Order/{confirmed.OrderId}/status", new { status = "Confirmed" });
            await _api.Manager.PatchAsJsonAsync($"/api/Order/{rejected.OrderId}/status", new { status = "Rejected" });

            Assert.Equal(6, await _api.StockOf(confirmed.ProductId));
            Assert.Equal(10, await _api.StockOf(rejected.ProductId));
        }

        [Fact]
        public async Task Payments_follow_the_rules()
        {
            var (client, orderId, _) = await OnlineOrder(100, 5, 2);
            Task<HttpResponseMessage> Pay(object body) => client.PostAsJsonAsync("/api/Payment", body);
            Task<HttpResponseMessage> Mark(int id) =>
                _api.Manager.PatchAsJsonAsync($"/api/Payment/{id}/status", new { status = "Paid" });

            var noTransaction = await Pay(new { orderId, paymentMethod = "Card" });
            var badMethod = await Pay(new { orderId, paymentMethod = "Cheque" });
            var tooMuch = await Pay(new { orderId, paymentMethod = "Cash", amount = 201 });
            var part = await Pay(new { orderId, paymentMethod = "Card", transactionId = $"T-{orderId}", amount = 50 });
            var rest = await Pay(new { orderId, paymentMethod = "Cash" });
            var more = await Pay(new { orderId, paymentMethod = "Cash" });

            Assert.Equal(HttpStatusCode.BadRequest, noTransaction.StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, badMethod.StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, tooMuch.StatusCode);
            Assert.Equal(HttpStatusCode.Created, part.StatusCode);
            var restPayment = await Json(rest);
            Assert.Equal(150, restPayment.GetProperty("amount").GetDecimal());
            Assert.Equal(JsonValueKind.Null, restPayment.GetProperty("paidAt").ValueKind);
            Assert.Equal(HttpStatusCode.Conflict, more.StatusCode);

            Assert.Equal(HttpStatusCode.NoContent, (await Mark(restPayment.GetProperty("id").GetInt32())).StatusCode);
            var payments = await Get(client, $"/api/Payment/order/{orderId}");
            var paid = payments.EnumerateArray().Single(p => p.GetProperty("status").GetString() == "Paid");
            Assert.NotEqual(JsonValueKind.Null, paid.GetProperty("paidAt").ValueKind);

            // A paid order can no longer be cancelled by the customer, and keeps its stock
            Assert.Equal(HttpStatusCode.Conflict, (await client.PatchAsync($"/api/Order/{orderId}/cancel", null)).StatusCode);
        }

        [Fact]
        public async Task Staff_can_record_payment_for_an_in_store_sale()
        {
            var (_, variantId, _) = await _api.NewVariant(75, 5);
            var orderId = (await Json(await Sell(_api.Manager, variantId, 1))).GetProperty("id").GetInt32();

            var response = await _api.Manager.PostAsJsonAsync("/api/Payment", new { orderId, paymentMethod = "cash" });

            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            Assert.Equal(75, (await Json(response)).GetProperty("amount").GetDecimal());
        }

        [Fact]
        public async Task Customers_only_reach_their_own_data()
        {
            var (_, orderId, _) = await OnlineOrder(10, 5, 1);
            var (_, variantId, _) = await _api.NewVariant(10, 5);
            var (owner, _) = await _api.NewCustomer();
            var itemId = (await Json(await AddToCart(owner, variantId, 1))).GetProperty("items")[0].GetProperty("id").GetInt32();
            var (other, _) = await _api.NewCustomer();

            Assert.Equal(HttpStatusCode.Forbidden, (await other.GetAsync($"/api/Order/{orderId}")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await other.PatchAsync($"/api/Order/{orderId}/cancel", null)).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await other.GetAsync($"/api/Payment/order/{orderId}")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden,
                (await other.PostAsJsonAsync("/api/Payment", new { orderId, paymentMethod = "Cash" })).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await other.DeleteAsync($"/api/Cart/items/{itemId}")).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await _api.CreateClient().GetAsync("/api/Cart")).StatusCode);
        }

        [Fact]
        public async Task Product_details_list_variants_and_never_expose_password_hashes()
        {
            var (productId, variantId, _) = await _api.NewVariant(99, 7);

            var product = await Get(_api.CreateClient(), $"/api/Product/{productId}");
            var variant = Assert.Single(product.GetProperty("variants").EnumerateArray());
            var stock = Assert.Single(variant.GetProperty("stocks").EnumerateArray());

            Assert.Equal(variantId, variant.GetProperty("id").GetInt32());
            Assert.Equal("8GB", variant.GetProperty("ram").GetString());
            Assert.Equal(99, variant.GetProperty("price").GetDecimal());
            Assert.Equal("Main", stock.GetProperty("branchName").GetString());
            Assert.Equal(7, stock.GetProperty("quantity").GetInt32());

            var me = await _api.Manager.GetStringAsync("/api/Auth/me");
            var employees = await _api.Manager.GetStringAsync("/api/Employee");
            Assert.DoesNotContain("password", me + employees, StringComparison.OrdinalIgnoreCase);
        }

        [Fact]
        public async Task Variant_rules_give_the_right_status_codes()
        {
            var sold = await _api.NewVariant(10, 5);
            await Sell(_api.Manager, sold.VariantId, 1);
            var fields = new { productId = sold.ProductId, sku = $"EXTRA-{sold.VariantId}", color = "Red", price = 12 };

            var extra = await ApiFixture.Created(_api.Manager, "/api/ProductVariant", fields);
            var duplicate = await _api.Manager.PostAsJsonAsync("/api/ProductVariant", fields);
            var withHistory = await _api.Manager.DeleteAsync($"/api/ProductVariant/{sold.VariantId}");
            var unused = await _api.Manager.DeleteAsync($"/api/ProductVariant/{extra.GetProperty("id").GetInt32()}");
            var missing = await _api.Manager.GetAsync("/api/ProductVariant/999999");

            Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, withHistory.StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, unused.StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
        }

        [Fact]
        public async Task Removing_an_employee_keeps_their_sales()
        {
            var (_, variantId, _) = await _api.NewVariant(10, 5);
            var employee = await ApiFixture.Created(_api.Manager, "/api/Employee",
                new { name = "Seller", email = "seller@example.test", password = "test-password-1", designation = "Sales" });
            var seller = await _api.LogIn("seller@example.test");
            var orderId = (await Json(await Sell(seller, variantId, 1))).GetProperty("id").GetInt32();

            var removed = await _api.Manager.DeleteAsync($"/api/Employee/{employee.GetProperty("id").GetInt32()}");

            Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
            var order = await Get(_api.Manager, $"/api/Order/{orderId}");
            Assert.Equal(JsonValueKind.Null, order.GetProperty("employeeId").ValueKind);
            Assert.Equal(HttpStatusCode.Unauthorized, (await Sell(seller, variantId, 1)).StatusCode);
        }

        [Fact]
        public async Task Dashboards_and_cors_work()
        {
            var (customer, _) = await _api.NewCustomer();
            Assert.Equal(HttpStatusCode.OK, (await customer.GetAsync("/api/Dashboard/customer")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await _api.Manager.GetAsync("/api/Dashboard/employee")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await _api.Manager.GetAsync("/api/Dashboard/branch-manager")).StatusCode);

            var preflight = new HttpRequestMessage(HttpMethod.Options, "/api/Product");
            preflight.Headers.Add("Origin", "http://localhost:3000");
            preflight.Headers.Add("Access-Control-Request-Method", "GET");
            var response = await _api.CreateClient().SendAsync(preflight);

            Assert.Equal("http://localhost:3000", response.Headers.GetValues("Access-Control-Allow-Origin").Single());
        }
    }
}
