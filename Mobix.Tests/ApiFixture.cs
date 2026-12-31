using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Tier_X_App.DAL.EF;
using Xunit;

namespace Mobix.Tests
{
    // The real API on a fresh database, with one company, two branches, a manager and a catalog
    public class ApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
    {
        private const string Password = "test-password-1";
        private readonly string _connectionString = LocalDb.NewConnectionString();
        private readonly string _uploads = Path.Combine(Path.GetTempPath(), $"MobixTests_{Guid.NewGuid():N}");
        private int _sequence;

        public int BranchId { get; private set; }
        public int OtherBranchId { get; private set; }
        public int BrandId { get; private set; }
        public int CategoryId { get; private set; }
        public HttpClient Manager { get; private set; } = null!;

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Development");
            builder.UseSetting("ConnectionStrings:AppDbContext", _connectionString);
            builder.UseSetting("Uploads:Path", _uploads);
        }

        public async Task InitializeAsync()
        {
            using (var scope = Services.CreateScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                LocalDb.Require(db);
                await Microsoft.EntityFrameworkCore.RelationalDatabaseFacadeExtensions.MigrateAsync(db.Database);
            }

            var anonymous = CreateClient();
            var company = await Created(anonymous, "/api/Company",
                new { name = "Mobix", address = "Road 1", phone = "0100", email = "info@example.test" });
            var companyId = company.GetProperty("id").GetInt32();

            BranchId = (await Created(anonymous, "/api/Branch",
                new { name = "Main", address = "Road 1", phone = "0100", companyId })).GetProperty("id").GetInt32();

            await Created(anonymous, "/api/Employee/bootstrap-manager",
                new { name = "Manager", email = "manager@example.test", password = Password, branchId = BranchId });
            Manager = await LogIn("manager@example.test");

            OtherBranchId = (await Created(Manager, "/api/Branch",
                new { name = "Second", address = "Road 2", phone = "0101", companyId })).GetProperty("id").GetInt32();
            BrandId = (await Created(Manager, "/api/Brand", new { name = "Acme" })).GetProperty("id").GetInt32();
            CategoryId = (await Created(Manager, "/api/Category", new { name = "Phones" })).GetProperty("id").GetInt32();
        }

        async Task IAsyncLifetime.DisposeAsync()
        {
            using (var scope = Services.CreateScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                LocalDb.Require(db);
                await db.Database.EnsureDeletedAsync();
            }

            await base.DisposeAsync();
            if (Directory.Exists(_uploads))
                Directory.Delete(_uploads, true);
        }

        public async Task<HttpClient> LogIn(string email)
        {
            var client = CreateClient();
            var response = await client.PostAsJsonAsync("/api/Auth/login", new { email, password = Password });
            response.EnsureSuccessStatusCode();
            return client;
        }

        public async Task<(HttpClient Client, string Id)> NewCustomer()
        {
            var email = $"customer{Interlocked.Increment(ref _sequence)}@example.test";
            var user = await Created(CreateClient(), "/api/Auth/register",
                new { name = "Customer", email, password = Password });
            return (await LogIn(email), user.GetProperty("user").GetProperty("id").GetString()!);
        }

        // A signed-in employee of the main branch, or of the second one
        public async Task<(HttpClient Client, int EmployeeId)> NewEmployee(string designation, bool otherBranch = false)
        {
            var email = $"staff{Interlocked.Increment(ref _sequence)}@example.test";
            var employee = await Created(Manager, "/api/Employee", new { name = $"Staff {email}", email, password = Password, designation });
            var id = employee.GetProperty("id").GetInt32();

            if (otherBranch)
            {
                // The API only adds staff to the manager's own branch
                using var scope = Services.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                db.Employees.Single(e => e.Id == id).BranchId = OtherBranchId;
                await db.SaveChangesAsync();
            }

            return (await LogIn(email), id);
        }

        // A new product with one variant, stocked in the main branch
        public async Task<(int ProductId, int VariantId, int StockId)> NewVariant(decimal price, int stock)
        {
            var n = Interlocked.Increment(ref _sequence);
            var product = await Created(Manager, "/api/Product", new
            {
                name = $"Phone {n}",
                model = $"M{n}",
                brandId = BrandId,
                categoryId = CategoryId,
                variants = new[] { new { sku = $"SKU-{n}", color = "Black", ram = "8GB", storage = "128GB", price } }
            });
            var variantId = product.GetProperty("variants")[0].GetProperty("id").GetInt32();

            var response = await Manager.PostAsJsonAsync("/api/Stock", new { productVariantId = variantId, quantity = stock });
            response.EnsureSuccessStatusCode();
            var stockId = (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

            return (product.GetProperty("id").GetInt32(), variantId, stockId);
        }

        public async Task<int> StockOf(int productId)
        {
            var product = await CreateClient().GetFromJsonAsync<JsonElement>($"/api/Product/{productId}");
            return product.GetProperty("totalAvailableStock").GetInt32();
        }

        public static async Task<JsonElement> Created(HttpClient client, string url, object body)
        {
            var response = await client.PostAsJsonAsync(url, body);
            var text = await response.Content.ReadAsStringAsync();
            Assert.True(response.StatusCode == HttpStatusCode.Created, $"POST {url} gave {(int)response.StatusCode}: {text}");
            return JsonSerializer.Deserialize<JsonElement>(text);
        }
    }
}
