using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace Mobix.Tests
{
    public class ProductManagementTests : IClassFixture<ApiFixture>
    {
        private static readonly byte[] Png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3, 4];
        private readonly ApiFixture _api;

        public ProductManagementTests(ApiFixture api)
        {
            _api = api;
        }

        private static Task<HttpResponseMessage> SetActive(HttpClient client, int id, bool isActive) =>
            client.PatchAsJsonAsync($"/api/Product/{id}/active", new { isActive });

        private static Task<HttpResponseMessage> Upload(HttpClient client, byte[] bytes, string name = "photo.png")
        {
            var file = new ByteArrayContent(bytes);
            file.Headers.ContentType = new MediaTypeHeaderValue("image/png");
            return client.PostAsync("/api/Product/image", new MultipartFormDataContent { { file, "file", name } });
        }

        private static async Task<bool> Lists(HttpClient client, int id, string query = "") =>
            (await client.GetFromJsonAsync<JsonElement>($"/api/Product{query}"))
                .EnumerateArray().Any(p => p.GetProperty("id").GetInt32() == id);

        [Fact]
        public async Task Products_with_stock_or_orders_cannot_be_deleted()
        {
            var stocked = await _api.NewVariant(10, 5);
            var sold = await _api.NewVariant(10, 1);
            (await _api.Manager.PostAsJsonAsync("/api/Order/in-store",
                new { items = new[] { new { productVariantId = sold.VariantId, quantity = 1 } } })).EnsureSuccessStatusCode();

            var withStock = await _api.Manager.DeleteAsync($"/api/Product/{stocked.ProductId}");
            var withOrders = await _api.Manager.DeleteAsync($"/api/Product/{sold.ProductId}");

            Assert.Equal(HttpStatusCode.Conflict, withStock.StatusCode);
            Assert.Contains("stock", await withStock.Content.ReadAsStringAsync());
            Assert.Equal(HttpStatusCode.Conflict, withOrders.StatusCode);
            Assert.Contains("order history", await withOrders.Content.ReadAsStringAsync());
            Assert.True(await Lists(_api.Manager, stocked.ProductId));
        }

        [Fact]
        public async Task Inactive_products_leave_the_shop_and_come_back()
        {
            var (productId, variantId, _) = await _api.NewVariant(10, 5);
            var (customer, _) = await _api.NewCustomer();
            (await customer.PostAsJsonAsync("/api/Cart/items", new { productVariantId = variantId, quantity = 1 })).EnsureSuccessStatusCode();

            Assert.Equal(HttpStatusCode.NoContent, (await SetActive(_api.Manager, productId, false)).StatusCode);

            // Gone for shoppers, even when they ask for inactive products
            Assert.False(await Lists(customer, productId));
            Assert.False(await Lists(customer, productId, "?includeInactive=true"));
            Assert.False(await Lists(customer, productId, "/search?keyword=Phone"));
            Assert.Equal(HttpStatusCode.NotFound, (await customer.GetAsync($"/api/Product/{productId}")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await customer.GetAsync($"/api/ProductVariant/{variantId}")).StatusCode);
            foreach (var url in new[] { $"/api/ProductVariant?productId={productId}", $"/api/Stock/product/{productId}" })
            {
                Assert.Equal(0, (await customer.GetFromJsonAsync<JsonElement>(url)).GetArrayLength());
                Assert.Equal(1, (await _api.Manager.GetFromJsonAsync<JsonElement>(url)).GetArrayLength());
            }

            // Still there for staff
            Assert.False(await Lists(_api.Manager, productId));
            Assert.True(await Lists(_api.Manager, productId, "?includeInactive=true"));
            Assert.Equal(HttpStatusCode.OK, (await _api.Manager.GetAsync($"/api/Product/{productId}")).StatusCode);

            // Not sold anywhere, including from a cart that already had it
            var add = await customer.PostAsJsonAsync("/api/Cart/items", new { productVariantId = variantId, quantity = 1 });
            var checkout = await customer.PostAsJsonAsync("/api/Order/checkout", new { branchId = _api.BranchId, shippingAddress = "Home" });
            var sale = await _api.Manager.PostAsJsonAsync("/api/Order/in-store", new { items = new[] { new { productVariantId = variantId, quantity = 1 } } });
            Assert.All([add, checkout, sale], r => Assert.Equal(HttpStatusCode.Conflict, r.StatusCode));
            Assert.Equal(5, (await _api.Manager.GetFromJsonAsync<JsonElement>($"/api/Product/{productId}")).GetProperty("totalAvailableStock").GetInt32());

            (await SetActive(_api.Manager, productId, true)).EnsureSuccessStatusCode();
            Assert.True(await Lists(customer, productId));
            Assert.Equal(HttpStatusCode.Created,
                (await customer.PostAsJsonAsync("/api/Order/checkout", new { branchId = _api.BranchId, shippingAddress = "Home" })).StatusCode);
        }

        [Fact]
        public async Task Odd_input_is_refused_instead_of_crashing()
        {
            var longText = new string('x', 5000);
            foreach (var url in new[] { "Product", "Brand", "Category" })
                Assert.Equal(HttpStatusCode.BadRequest, (await _api.Manager.GetAsync($"/api/{url}/search?keyword={longText}")).StatusCode);

            var product = await _api.Manager.PostAsJsonAsync("/api/Product",
                new { name = "P", model = "M", brandId = _api.BrandId, categoryId = _api.CategoryId, variants = new object?[] { null } });
            var sale = await _api.Manager.PostAsJsonAsync("/api/Order/in-store", new { items = new object?[] { null } });
            Assert.All([product, sale], r => Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode));
        }

        [Fact]
        public async Task Only_employees_can_deactivate_and_upload()
        {
            var (productId, _, _) = await _api.NewVariant(10, 5);
            var (customer, _) = await _api.NewCustomer();

            Assert.Equal(HttpStatusCode.Unauthorized, (await SetActive(_api.CreateClient(), productId, false)).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await SetActive(customer, productId, false)).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await Upload(_api.CreateClient(), Png)).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await Upload(customer, Png)).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await _api.Manager.PatchAsJsonAsync($"/api/Product/{productId}/active", new { })).StatusCode);
        }

        [Fact]
        public async Task Uploads_check_the_real_type_and_size()
        {
            var saved = await Upload(_api.Manager, Png);
            Assert.Equal(HttpStatusCode.Created, saved.StatusCode);
            var url = (await saved.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("imageUrl").GetString()!;
            Assert.StartsWith("/api/uploads/products/", url);

            var served = await _api.CreateClient().GetAsync(url);
            Assert.Equal("image/png", served.Content.Headers.ContentType!.MediaType);
            Assert.Equal(Png, await served.Content.ReadAsByteArrayAsync());

            var script = await Upload(_api.Manager, "<script>alert(1)</script>"u8.ToArray());
            var empty = await Upload(_api.Manager, []);
            var large = await Upload(_api.Manager, [.. Png, .. new byte[5 * 1024 * 1024]]);
            Assert.All([script, empty, large], r => Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode));
            Assert.Contains("JPG, PNG and WebP", await script.Content.ReadAsStringAsync());
            Assert.Contains("5 MB", await large.Content.ReadAsStringAsync());
        }
    }
}
