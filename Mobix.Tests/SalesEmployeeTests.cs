using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.BLL.Services;
using Tier_X_App.DAL.EF;
using Xunit;

namespace Mobix.Tests
{
    public class SalesEmployeeTests : IClassFixture<ApiFixture>
    {
        private readonly ApiFixture _api;

        public SalesEmployeeTests(ApiFixture api)
        {
            _api = api;
        }

        private static async Task<JsonElement> Json(HttpResponseMessage response) =>
            await response.Content.ReadFromJsonAsync<JsonElement>();

        private static Task<HttpResponseMessage> Send(HttpClient client, string method, string url, object? body = null) =>
            client.SendAsync(new HttpRequestMessage(new HttpMethod(method), url) { Content = body == null ? null : JsonContent.Create(body) });

        private static Task<HttpResponseMessage> SetOrder(HttpClient client, int id, string status) =>
            Send(client, "PATCH", $"/api/Order/{id}/status", new { status });

        private static Task<HttpResponseMessage> SetPayment(HttpClient client, int id, string status) =>
            Send(client, "PATCH", $"/api/Payment/{id}/status", new { status });

        private static Task<HttpResponseMessage> AskRefund(HttpClient client, int paymentId, string reason = "Faulty screen") =>
            Send(client, "POST", "/api/RefundRequest", new { paymentId, reason });

        private static async Task<string?> PaymentStatus(HttpClient client, int orderId) =>
            (await client.GetFromJsonAsync<JsonElement>($"/api/Payment/order/{orderId}"))[0].GetProperty("status").GetString();

        // A paid counter sale. Returns the order and its payment.
        private async Task<(int OrderId, int PaymentId)> PaidSale(HttpClient seller, decimal price = 100)
        {
            var (_, variantId, _) = await _api.NewVariant(price, 5);
            var order = await ApiFixture.Created(seller, "/api/Order/in-store",
                new { items = new[] { new { productVariantId = variantId, quantity = 1 } }, paymentMethod = "Cash" });
            return (order.GetProperty("id").GetInt32(), order.GetProperty("payments")[0].GetProperty("id").GetInt32());
        }

        private async Task<(int OrderId, int PaymentId, HttpClient Customer)> OnlineOrder()
        {
            var (_, variantId, _) = await _api.NewVariant(50, 5);
            var (customer, _) = await _api.NewCustomer();
            (await customer.PostAsJsonAsync("/api/Cart/items", new { productVariantId = variantId, quantity = 1 })).EnsureSuccessStatusCode();
            var orderId = (await ApiFixture.Created(customer, "/api/Order/checkout",
                new { branchId = _api.BranchId, shippingAddress = "Home" })).GetProperty("id").GetInt32();
            var paymentId = (await ApiFixture.Created(customer, "/api/Payment", new { orderId, paymentMethod = "Cash" })).GetProperty("id").GetInt32();
            return (orderId, paymentId, customer);
        }

        [Fact]
        public async Task Every_manager_only_endpoint_refuses_a_sales_employee()
        {
            var (seller, _) = await _api.NewEmployee("Sales Employee");
            var (productId, variantId, stockId) = await _api.NewVariant(10, 5);
            var (_, paymentId) = await PaidSale(seller);
            var (orderId, pendingPaymentId, _) = await OnlineOrder();
            var requestId = (await Json(await AskRefund(seller, paymentId))).GetProperty("id").GetInt32();
            var place = new { name = "X", address = "X", phone = "0", email = "x@example.test", companyId = 1 };

            (string Method, string Url, object? Body)[] calls =
            [
                ("POST", "/api/Stock", new { productVariantId = variantId, quantity = 1 }),
                ("PATCH", $"/api/Stock/{stockId}", new { quantity = 1 }),
                ("POST", "/api/Product", new { }),
                ("PATCH", $"/api/Product/{productId}", new { }),
                ("PATCH", $"/api/Product/{productId}/active", new { isActive = false }),
                ("DELETE", $"/api/Product/{productId}", null),
                ("POST", "/api/ProductVariant", new { }),
                ("PATCH", $"/api/ProductVariant/{variantId}", new { price = 1 }),
                ("DELETE", $"/api/ProductVariant/{variantId}", null),
                ("POST", "/api/Brand", new { name = "X" }),
                ("PATCH", $"/api/Brand/{_api.BrandId}", new { name = "X" }),
                ("DELETE", $"/api/Brand/{_api.BrandId}", null),
                ("POST", "/api/Category", new { name = "X" }),
                ("PATCH", $"/api/Category/{_api.CategoryId}", new { name = "X" }),
                ("DELETE", $"/api/Category/{_api.CategoryId}", null),
                ("GET", "/api/Employee", null),
                ("GET", "/api/Employee/1", null),
                ("POST", "/api/Employee", new { }),
                ("PATCH", "/api/Employee/1/designation", new { designation = "Sales" }),
                ("DELETE", "/api/Employee/1", null),
                ("POST", "/api/Company", place),
                ("PATCH", "/api/Company/1", place),
                ("DELETE", "/api/Company/1", null),
                ("POST", "/api/Branch", place),
                ("PATCH", $"/api/Branch/{_api.BranchId}", place),
                ("DELETE", $"/api/Branch/{_api.BranchId}", null),
                ("GET", "/api/Dashboard/employee", null),
                ("GET", "/api/Dashboard/branch-manager", null),
                ("PATCH", $"/api/RefundRequest/{requestId}/approve", new { }),
                ("PATCH", $"/api/RefundRequest/{requestId}/reject", new { note = "No" }),
                ("PATCH", $"/api/Payment/{paymentId}/status", new { status = "Refunded" }),
                ("PATCH", $"/api/Payment/{pendingPaymentId}/status", new { status = "Failed" }),
                ("PATCH", $"/api/Payment/{pendingPaymentId}/status", new { status = "Cancelled" }),
                ("POST", "/api/Payment", new { orderId, paymentMethod = "Cash" }),
                ("PATCH", $"/api/Order/{orderId}/status", new { status = "Rejected" }),
                ("PATCH", $"/api/Order/{orderId}/status", new { status = "Cancelled" })
            ];

            var wrong = new List<string>();
            foreach (var (method, url, body) in calls)
            {
                var status = (await Send(seller, method, url, body)).StatusCode;
                if (status != HttpStatusCode.Forbidden)
                    wrong.Add($"{method} {url}: {(int)status}");
            }

            var picture = new MultipartFormDataContent { { new ByteArrayContent([1, 2, 3]), "file", "a.png" } };
            if ((await seller.PostAsync("/api/Product/image", picture)).StatusCode != HttpStatusCode.Forbidden)
                wrong.Add("POST /api/Product/image");

            Assert.True(wrong.Count == 0, string.Join("\n", wrong));
        }

        [Fact]
        public async Task Sales_employee_moves_orders_forward_and_marks_payments_paid()
        {
            var (seller, _) = await _api.NewEmployee("Sales Employee");
            var (orderId, paymentId, _) = await OnlineOrder();

            foreach (var status in new[] { "Confirmed", "Processing", "Shipped", "Delivered" })
                Assert.Equal(HttpStatusCode.NoContent, (await SetOrder(seller, orderId, status)).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await SetPayment(seller, paymentId, "Paid")).StatusCode);

            Assert.All(new[] { "/api/Stock", "/api/Stock/low-stock", "/api/Product?includeInactive=true", "/api/Payment/branch-payments", "/api/Order/branch-orders" },
                url => Assert.Equal(HttpStatusCode.OK, seller.GetAsync(url).Result.StatusCode));

            var order = await seller.GetFromJsonAsync<JsonElement>($"/api/Order/{orderId}");
            Assert.Equal("Online", order.GetProperty("soldBy").GetString());
            Assert.NotEqual(JsonValueKind.Null, order.GetProperty("payments")[0].GetProperty("paidAt").ValueKind);
        }

        [Fact]
        public async Task Staff_never_reach_another_branch()
        {
            var (mine, _) = await _api.NewEmployee("Sales Employee");
            var (outsider, _) = await _api.NewEmployee("Sales Employee", otherBranch: true);
            var (otherManager, _) = await _api.NewEmployee("Branch Manager", otherBranch: true);
            var (saleId, salePaymentId) = await PaidSale(mine);
            var (orderId, paymentId, _) = await OnlineOrder();
            var requestId = (await Json(await AskRefund(mine, salePaymentId))).GetProperty("id").GetInt32();

            HttpResponseMessage[] refused =
            [
                await outsider.GetAsync($"/api/Order/{saleId}"),
                await outsider.GetAsync($"/api/Payment/order/{saleId}"),
                await SetOrder(outsider, orderId, "Confirmed"),
                await SetPayment(outsider, paymentId, "Paid"),
                await AskRefund(outsider, salePaymentId),
                await Send(otherManager, "PATCH", $"/api/RefundRequest/{requestId}/approve", new { }),
                await Send(otherManager, "PATCH", $"/api/RefundRequest/{requestId}/reject", new { note = "No" }),
                await Send(outsider, "POST", "/api/Order/in-store", new { branchId = _api.BranchId, items = new[] { new { productVariantId = 1, quantity = 1 } } })
            ];
            Assert.All(refused, r => Assert.Equal(HttpStatusCode.Forbidden, r.StatusCode));

            foreach (var url in new[] { "/api/Order/branch-orders", "/api/Payment/branch-payments", "/api/RefundRequest", "/api/Stock" })
                Assert.Empty((await outsider.GetFromJsonAsync<JsonElement>(url)).EnumerateArray());
            Assert.Equal("Paid", await PaymentStatus(mine, saleId));
        }

        [Fact]
        public async Task Refund_requests_are_single_and_approval_refunds_the_payment()
        {
            var (seller, sellerId) = await _api.NewEmployee("Sales Employee");
            var (orderId, paymentId) = await PaidSale(seller);
            var (_, unpaidId, customer) = await OnlineOrder();

            var asked = await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => AskRefund(seller, paymentId)));
            Assert.Equal(1, asked.Count(r => r.StatusCode == HttpStatusCode.Created));
            Assert.Equal(4, asked.Count(r => r.StatusCode == HttpStatusCode.Conflict));
            Assert.Equal(HttpStatusCode.Conflict, (await AskRefund(seller, unpaidId)).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await AskRefund(seller, paymentId, " ")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await AskRefund(seller, 999999)).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await AskRefund(customer, unpaidId)).StatusCode);

            var request = await Json(asked.Single(r => r.StatusCode == HttpStatusCode.Created));
            var url = $"/api/RefundRequest/{request.GetProperty("id").GetInt32()}";
            Assert.Equal(sellerId, request.GetProperty("requestedByEmployeeId").GetInt32());

            // Rejecting needs a note, leaves the payment alone and allows a new request
            Assert.Equal(HttpStatusCode.BadRequest, (await Send(_api.Manager, "PATCH", url + "/reject", new { })).StatusCode);
            var rejected = await Json(await Send(_api.Manager, "PATCH", url + "/reject", new { note = "No fault found" }));
            Assert.Equal("Rejected", rejected.GetProperty("status").GetString());
            Assert.Equal("No fault found", rejected.GetProperty("reviewNote").GetString());
            Assert.Equal("Paid", await PaymentStatus(seller, orderId));

            var again = (await Json(await AskRefund(seller, paymentId))).GetProperty("id").GetInt32();
            var approvals = await Task.WhenAll(Enumerable.Range(0, 4).Select(_ => Send(_api.Manager, "PATCH", $"/api/RefundRequest/{again}/approve", new { })));
            Assert.Equal(1, approvals.Count(r => r.StatusCode == HttpStatusCode.OK));
            Assert.Equal(3, approvals.Count(r => r.StatusCode == HttpStatusCode.Conflict));
            var approved = await Json(approvals.Single(r => r.StatusCode == HttpStatusCode.OK));
            Assert.NotEqual(JsonValueKind.Null, approved.GetProperty("reviewedAt").ValueKind);
            Assert.Equal("Refunded", await PaymentStatus(seller, orderId));
            Assert.Equal(HttpStatusCode.Conflict, (await AskRefund(seller, paymentId)).StatusCode);
        }

        [Fact]
        public async Task A_direct_refund_closes_the_pending_request()
        {
            var (seller, _) = await _api.NewEmployee("Sales Employee");
            var (_, paymentId) = await PaidSale(seller);
            var id = (await Json(await AskRefund(seller, paymentId))).GetProperty("id").GetInt32();

            Assert.Equal(HttpStatusCode.NoContent, (await SetPayment(_api.Manager, paymentId, "Refunded")).StatusCode);

            var requests = await seller.GetFromJsonAsync<JsonElement>("/api/RefundRequest?status=Approved");
            Assert.Contains(requests.EnumerateArray(), r => r.GetProperty("id").GetInt32() == id);
        }

        [Fact]
        public async Task Counter_sale_saves_customer_payment_and_seller_together()
        {
            var (seller, sellerId) = await _api.NewEmployee("Sales Employee");
            var (productId, variantId, _) = await _api.NewVariant(120, 5);
            var items = new[] { new { productVariantId = variantId, quantity = 2 } };
            Task<HttpResponseMessage> Sell(object body) => seller.PostAsJsonAsync("/api/Order/in-store", body);

            // Refused sales save nothing and give the stock back
            var noId = await Sell(new { items, paymentMethod = "Card" });
            var stalePrice = await Sell(new { items, paymentMethod = "Cash", expectedTotal = 200 });
            var tooMany = await Sell(new { items = new[] { new { productVariantId = variantId, quantity = 6 } }, paymentMethod = "Cash" });
            Assert.Equal(HttpStatusCode.BadRequest, noId.StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, stalePrice.StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, tooMany.StatusCode);
            Assert.Equal(5, await _api.StockOf(productId));

            // The seller comes from the session, whatever the body says
            var sold = await Sell(new { items, paymentMethod = "Card", transactionId = $"TX-{variantId}", expectedTotal = 240, customerName = " Rahim ", customerPhone = "01700", employeeId = 1, soldBy = "Someone else" });
            Assert.Equal(HttpStatusCode.Created, sold.StatusCode);
            var order = await Json(sold);
            var payment = Assert.Single(order.GetProperty("payments").EnumerateArray());
            Assert.Equal(sellerId, order.GetProperty("employeeId").GetInt32());
            Assert.StartsWith("Staff ", order.GetProperty("soldBy").GetString());
            Assert.Equal("Rahim", order.GetProperty("customerName").GetString());
            Assert.Equal("01700", order.GetProperty("customerPhone").GetString());
            Assert.Equal("Paid", payment.GetProperty("status").GetString());
            Assert.Equal(240, payment.GetProperty("amount").GetDecimal());
            Assert.NotEqual(JsonValueKind.Null, payment.GetProperty("paidAt").ValueKind);

            Assert.Equal(HttpStatusCode.Conflict, (await Sell(new { items, paymentMethod = "Card", transactionId = $"TX-{variantId}" })).StatusCode);
            Assert.Equal(3, await _api.StockOf(productId));
        }

        [Fact]
        public async Task My_sales_and_overview_show_only_the_employees_own_sales()
        {
            var (seller, _) = await _api.NewEmployee("Sales Employee");
            var (colleague, _) = await _api.NewEmployee("Sales Employee");
            var today = await PaidSale(seller, 100);
            var refunded = await PaidSale(seller, 30);
            var lastWeek = await PaidSale(seller, 7);
            await PaidSale(colleague, 1000);
            (await SetPayment(_api.Manager, refunded.PaymentId, "Refunded")).EnsureSuccessStatusCode();
            using (var scope = _api.Services.CreateScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var date = DateTime.UtcNow.AddDays(-10);
                await db.Orders.Where(o => o.Id == lastWeek.OrderId).ExecuteUpdateAsync(u => u.SetProperty(o => o.OrderDate, date));
            }

            async Task Expect(string period, int count, decimal total)
            {
                var sales = await seller.GetFromJsonAsync<JsonElement>($"/api/Order/my-sales?period={period}");
                Assert.Equal(count, sales.GetProperty("orderCount").GetInt32());
                Assert.Equal(total, sales.GetProperty("totalSales").GetDecimal());
            }
            await Expect("today", 2, 100);
            await Expect("7days", 2, 100);
            await Expect("30days", 3, 107);
            Assert.Equal(HttpStatusCode.BadRequest, (await seller.GetAsync("/api/Order/my-sales?period=year")).StatusCode);

            var text = await seller.GetStringAsync("/api/Dashboard/sales");
            var overview = JsonSerializer.Deserialize<JsonElement>(text);
            Assert.Equal(100, overview.GetProperty("mySalesToday").GetDecimal());
            Assert.Equal(2, overview.GetProperty("myOrdersToday").GetInt32());
            Assert.DoesNotContain("totalBranchSales", text);
        }

        [Fact]
        public async Task Branch_totals_leave_out_refunded_payments()
        {
            async Task<(decimal All, decimal Delivered)> Totals()
            {
                var manager = await _api.Manager.GetFromJsonAsync<JsonElement>("/api/Dashboard/branch-manager");
                var employee = await _api.Manager.GetFromJsonAsync<JsonElement>("/api/Dashboard/employee");
                var all = manager.GetProperty("totalBranchSales").GetDecimal();
                Assert.Equal(all, employee.GetProperty("totalBranchSales").GetDecimal());
                return (all, manager.GetProperty("deliveredSales").GetDecimal());
            }

            var (seller, _) = await _api.NewEmployee("Sales Employee");
            var before = await Totals();
            var (_, paymentId) = await PaidSale(seller, 80);
            await PaidSale(seller, 25);
            Assert.Equal((before.All + 105, before.Delivered + 105), await Totals());

            // Asking changes nothing until the manager approves
            var requestId = (await Json(await AskRefund(seller, paymentId))).GetProperty("id").GetInt32();
            Assert.Equal((before.All + 105, before.Delivered + 105), await Totals());
            (await Send(_api.Manager, "PATCH", $"/api/RefundRequest/{requestId}/approve", new { note = "OK" })).EnsureSuccessStatusCode();
            Assert.Equal((before.All + 25, before.Delivered + 25), await Totals());
        }

        [Fact]
        public async Task An_online_order_paid_again_after_a_refund_counts_again()
        {
            var (orderId, paymentId, customer) = await OnlineOrder();
            async Task<decimal> Total() =>
                (await _api.Manager.GetFromJsonAsync<JsonElement>("/api/Dashboard/branch-manager")).GetProperty("totalBranchSales").GetDecimal();

            var open = await Total();
            (await SetPayment(_api.Manager, paymentId, "Paid")).EnsureSuccessStatusCode();
            Assert.Equal(open, await Total());
            (await SetPayment(_api.Manager, paymentId, "Refunded")).EnsureSuccessStatusCode();
            Assert.Equal(open - 50, await Total());

            var again = (await ApiFixture.Created(customer, "/api/Payment", new { orderId, paymentMethod = "Cash" })).GetProperty("id").GetInt32();
            (await SetPayment(_api.Manager, again, "Paid")).EnsureSuccessStatusCode();
            Assert.Equal(open, await Total());
        }

        [Fact]
        public async Task A_delivered_order_is_paid_on_delivery_but_not_again_after_a_refund()
        {
            var (orderId, paymentId, customer) = await OnlineOrder();
            (await SetPayment(_api.Manager, paymentId, "Failed")).EnsureSuccessStatusCode();
            foreach (var status in new[] { "Confirmed", "Processing", "Shipped", "Delivered" })
                (await Send(_api.Manager, "PATCH", $"/api/Order/{orderId}/status", new { status })).EnsureSuccessStatusCode();

            var cash = (await ApiFixture.Created(customer, "/api/Payment", new { orderId, paymentMethod = "Cash" })).GetProperty("id").GetInt32();
            (await SetPayment(_api.Manager, cash, "Paid")).EnsureSuccessStatusCode();
            (await SetPayment(_api.Manager, cash, "Refunded")).EnsureSuccessStatusCode();

            Assert.Equal(HttpStatusCode.Conflict, (await Send(customer, "POST", "/api/Payment", new { orderId, paymentMethod = "Cash" })).StatusCode);
        }

        [Fact]
        public async Task Words_in_the_address_are_never_read_as_ids()
        {
            Assert.All(new[] { "Order", "Product", "ProductVariant", "Brand", "Category", "Company", "Branch", "Employee", "Stock/product", "Payment/order" },
                url => Assert.Equal(HttpStatusCode.NotFound, _api.Manager.GetAsync($"/api/{url}/not-an-id").Result.StatusCode));
        }

        [Fact]
        public async Task Staff_see_the_phone_number_of_an_online_customer()
        {
            var (orderId, _, customer) = await OnlineOrder();
            (await Send(customer, "PATCH", "/api/Auth/profile", new { name = "Customer", phone = "01811" })).EnsureSuccessStatusCode();

            var order = await _api.Manager.GetFromJsonAsync<JsonElement>($"/api/Order/{orderId}");
            Assert.Equal("01811", order.GetProperty("customerPhone").GetString());
        }

        [Fact]
        public async Task Removing_an_employee_keeps_their_refund_requests()
        {
            var (seller, sellerId) = await _api.NewEmployee("Sales Employee");
            var (orderId, paymentId) = await PaidSale(seller);
            var id = (await Json(await AskRefund(seller, paymentId))).GetProperty("id").GetInt32();

            Assert.Equal(HttpStatusCode.NoContent, (await _api.Manager.DeleteAsync($"/api/Employee/{sellerId}")).StatusCode);

            var request = (await _api.Manager.GetFromJsonAsync<JsonElement>("/api/RefundRequest?status=Pending"))
                .EnumerateArray().Single(r => r.GetProperty("id").GetInt32() == id);
            Assert.Equal(JsonValueKind.Null, request.GetProperty("requestedByName").ValueKind);
            var order = await _api.Manager.GetFromJsonAsync<JsonElement>($"/api/Order/{orderId}");
            Assert.Equal("Not recorded", order.GetProperty("soldBy").GetString());
        }

        [Fact]
        public void Days_start_at_midnight_in_Bangladesh()
        {
            // 19:30 UTC is already 01:30 the next day in Dhaka
            var now = new DateTime(2026, 5, 10, 19, 30, 0, DateTimeKind.Utc);
            Assert.Equal(new DateTime(2026, 5, 10, 18, 0, 0), ShopCalendar.StartOf("today", now));
            Assert.Equal(new DateTime(2026, 5, 4, 18, 0, 0), ShopCalendar.StartOf("7days", now));
            Assert.Throws<BadRequestException>(() => ShopCalendar.StartOf(null, now));
        }
    }
}
