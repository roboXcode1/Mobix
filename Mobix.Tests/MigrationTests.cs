using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;
using Xunit;

namespace Mobix.Tests
{
    // Rehearses the migration on data shaped like the old database
    public class MigrationTests : IAsyncLifetime
    {
        private const string Initial = "20261217185401_Initial";
        private readonly AppDbContext _db = LocalDb.Context(LocalDb.NewConnectionString());

        public async Task InitializeAsync()
        {
            LocalDb.Require(_db);
            await _db.GetService<IMigrator>().MigrateAsync(Initial);
            await _db.Database.ExecuteSqlRawAsync(@"
INSERT INTO companies (Name, Address, Phone, Email) VALUES ('C', 'A', '1', 'c@example.test');
INSERT INTO branches (Name, Address, Phone, CompanyId) VALUES ('B', 'A', '1', 1);
INSERT INTO application_users (Id, Name, Email, PasswordHash, Role) VALUES ('u1', 'U', 'u@example.test', 'x', 'Customer');
INSERT INTO phone_brands (Name) VALUES ('Acme');
INSERT INTO categories (Name) VALUES ('Phones');
INSERT INTO products (Name, Model, Price, PhoneBrandId, CategoryId) VALUES ('One', 'M1', 100.25, 1, 1), ('Two', 'M2', 200, 1, 1);
INSERT INTO stocks (ProductId, BranchId, Quantity) VALUES (1, 1, 10), (2, 1, 4);
-- two active carts, with repeated items in and across them
INSERT INTO carts (CustomerId, CreatedAt, Status) VALUES ('u1', GETUTCDATE(), 'Active'), ('u1', GETUTCDATE(), 'Active');
INSERT INTO cart_items (CartId, ProductId, Quantity) VALUES (1, 1, 2), (1, 1, 3), (2, 1, 4), (2, 2, 999), (2, 2, 999);
INSERT INTO orders (CustomerId, BranchId, OrderDate, TotalAmount, Status, ShippingAddress)
VALUES ('u1', 1, GETUTCDATE(), 300, 'Pending', 'H'), ('u1', 1, GETUTCDATE(), 200, 'Delivered', 'H');
INSERT INTO order_items (OrderId, ProductId, Quantity, UnitPrice) VALUES (1, 1, 1, 100), (1, 1, 2, 100), (2, 2, 1, 200);
INSERT INTO payments (OrderId, Amount, PaymentMethod, Status) VALUES (1, 300, 'Cash on delivery', 'Pending'), (2, 200, 'Mobile banking', 'Paid'),
    (2, 200, 'bKash', 'Refunded'), (2, 200, 'Mobile Financial Service', 'Cancelled');");
        }

        public async Task DisposeAsync()
        {
            LocalDb.Require(_db);
            await _db.Database.EnsureDeletedAsync();
            await _db.DisposeAsync();
        }

        [Fact]
        public async Task Migration_keeps_and_merges_the_data()
        {
            await _db.Database.MigrateAsync();

            Assert.Equal("Acme", (await _db.Brands.SingleAsync()).Name);
            Assert.All(await _db.Products.ToListAsync(), p => Assert.Equal(1, p.BrandId));
            Assert.All(await _db.Products.ToListAsync(), p => Assert.True(p.IsActive));

            var variants = await _db.ProductVariants.OrderBy(v => v.ProductId).ToListAsync();
            Assert.Equal(["P1-DEFAULT", "P2-DEFAULT"], variants.Select(v => v.SKU));
            Assert.Equal([100.25m, 200m], variants.Select(v => v.Price));
            Assert.All(variants, v => Assert.Equal("Default", v.Color));

            // The pending order (3 of product one) now holds its stock
            var stocks = await _db.Stocks.OrderBy(s => s.ProductVariantId).ToListAsync();
            Assert.Equal([7, 4], stocks.Select(s => s.Quantity));

            var carts = await _db.Carts.OrderBy(c => c.Id).ToListAsync();
            Assert.Equal([CartStatus.Active, CartStatus.Completed], carts.Select(c => c.Status));
            var items = await _db.CartItems.OrderBy(i => i.ProductVariantId).ToListAsync();
            Assert.All(items, i => Assert.Equal(1, i.CartId));
            Assert.Equal([9, 1000], items.Select(i => i.Quantity));

            var orderItems = await _db.OrderItems.OrderBy(i => i.OrderId).ToListAsync();
            Assert.Equal([3, 1], orderItems.Select(i => i.Quantity));

            var payments = await _db.Payments.OrderBy(p => p.Id).ToListAsync();
            Assert.Equal(
                [PaymentMethod.Cash, PaymentMethod.MobileBanking, PaymentMethod.MobileBanking, PaymentMethod.MobileBanking],
                payments.Select(p => p.PaymentMethod));
            Assert.All(payments, p => Assert.Null(p.PaidAt));

            // Passwords are now optional, but the old ones stay
            Assert.Equal("x", (await _db.ApplicationUsers.SingleAsync()).PasswordHash);
            Assert.Empty(await _db.ExternalLogins.ToListAsync());

            Assert.False(_db.Database.HasPendingModelChanges());
        }

        [Theory]
        [InlineData("UPDATE payments SET PaymentMethod = 'Cheque' WHERE Id = 1", "Cheque")]
        [InlineData("UPDATE order_items SET UnitPrice = 90 WHERE Id = 2", "different prices")]
        [InlineData("UPDATE stocks SET Quantity = 2 WHERE ProductId = 1", "Not enough stock")]
        public async Task Migration_stops_without_changing_anything(string breakData, string expected)
        {
            await _db.Database.ExecuteSqlRawAsync(breakData);

            var error = await Assert.ThrowsAsync<SqlException>(() => _db.Database.MigrateAsync());

            Assert.Contains(expected, error.Message);
            Assert.Equal([Initial], await _db.Database.GetAppliedMigrationsAsync());
            Assert.Equal(5, await _db.Database.SqlQueryRaw<int>("SELECT COUNT(*) AS Value FROM cart_items").SingleAsync());
        }
    }
}
