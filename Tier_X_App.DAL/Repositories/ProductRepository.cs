using Microsoft.EntityFrameworkCore;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public class ProductRepository : IProductRepository
    {
        private readonly AppDbContext _context;

        public ProductRepository(AppDbContext context)
        {
            _context = context;
        }

        private IQueryable<Product> WithDetails()
        {
            return _context.Products
                .Include(p => p.Brand)
                .Include(p => p.Category)
                .Include(p => p.Variants)
                .ThenInclude(v => v.Stocks)
                .ThenInclude(s => s.Branch)
                .AsSplitQuery();
        }

        public async Task<IEnumerable<Product>> GetProducts(bool includeInactive)
        {
            return await WithDetails().Where(p => includeInactive || p.IsActive).OrderBy(p => p.Id).ToListAsync();
        }

        public async Task<Product?> GetProductById(int id)
        {
            return await WithDetails().FirstOrDefaultAsync(p => p.Id == id);
        }

        public async Task<IEnumerable<Product>> SearchProducts(string? keyword, int? brandId, int? categoryId)
        {
            var query = WithDetails().Where(p => p.IsActive);

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                var lowerKeyword = keyword.ToLower();
                query = query.Where(p => p.Name.ToLower().Contains(lowerKeyword) || p.Model.ToLower().Contains(lowerKeyword));
            }

            if (brandId.HasValue)
            {
                query = query.Where(p => p.BrandId == brandId.Value);
            }

            if (categoryId.HasValue)
            {
                query = query.Where(p => p.CategoryId == categoryId.Value);
            }

            return await query.OrderBy(p => p.Id).ToListAsync();
        }

        public async Task<int> CountProducts()
        {
            return await _context.Products.CountAsync();
        }

        public async Task CreateProduct(Product product)
        {
            await _context.Products.AddAsync(product);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateProduct(Product product)
        {
            // Already tracked: saves only the changed columns
            await _context.SaveChangesAsync();
        }

        public async Task DeleteProduct(Product product)
        {
            _context.Products.Remove(product);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> HasOrderItems(int productId)
        {
            return await _context.OrderItems.AnyAsync(oi => oi.ProductVariant!.ProductId == productId);
        }

        public async Task<bool> HasStocks(int productId)
        {
            return await _context.Stocks.AnyAsync(s => s.ProductVariant!.ProductId == productId);
        }

        public async Task<bool> HasCartItems(int productId)
        {
            return await _context.CartItems.AnyAsync(ci => ci.ProductVariant!.ProductId == productId);
        }
    }
}
