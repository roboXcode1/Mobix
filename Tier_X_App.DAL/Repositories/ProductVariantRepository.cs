using Microsoft.EntityFrameworkCore;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public class ProductVariantRepository : IProductVariantRepository
    {
        private readonly AppDbContext _context;

        public ProductVariantRepository(AppDbContext context)
        {
            _context = context;
        }

        private IQueryable<ProductVariant> WithDetails()
        {
            return _context.ProductVariants
                .Include(v => v.Product)
                .Include(v => v.Stocks)
                .ThenInclude(s => s.Branch);
        }

        public async Task<IEnumerable<ProductVariant>> GetVariants(int? productId)
        {
            var query = WithDetails();
            if (productId.HasValue)
            {
                query = query.Where(v => v.ProductId == productId.Value);
            }

            return await query.OrderBy(v => v.ProductId).ThenBy(v => v.Id).ToListAsync();
        }

        public async Task<ProductVariant?> GetVariantById(int id)
        {
            return await WithDetails().FirstOrDefaultAsync(v => v.Id == id);
        }

        public async Task<List<ProductVariant>> GetVariantsByIds(IReadOnlyCollection<int> ids)
        {
            return await _context.ProductVariants.AsNoTracking()
                .Include(v => v.Product)
                .Where(v => ids.Contains(v.Id))
                .ToListAsync();
        }

        public async Task<bool> SkuExists(string sku, int? exceptId)
        {
            return await _context.ProductVariants.AnyAsync(v => v.SKU == sku && v.Id != exceptId);
        }

        public async Task<int> CountByProduct(int productId)
        {
            return await _context.ProductVariants.CountAsync(v => v.ProductId == productId);
        }

        public async Task CreateVariant(ProductVariant variant)
        {
            await _context.ProductVariants.AddAsync(variant);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateVariant(ProductVariant variant)
        {
            // Already tracked: saves only the changed columns
            await _context.SaveChangesAsync();
        }

        public async Task DeleteVariant(ProductVariant variant)
        {
            _context.ProductVariants.Remove(variant);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> HasOrderItems(int variantId)
        {
            return await _context.OrderItems.AnyAsync(oi => oi.ProductVariantId == variantId);
        }

        public async Task<bool> HasStocks(int variantId)
        {
            return await _context.Stocks.AnyAsync(s => s.ProductVariantId == variantId);
        }

        public async Task<bool> HasCartItems(int variantId)
        {
            return await _context.CartItems.AnyAsync(ci => ci.ProductVariantId == variantId);
        }
    }
}
