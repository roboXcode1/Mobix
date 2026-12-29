using Microsoft.EntityFrameworkCore;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public class StockRepository : IStockRepository
    {
        private readonly AppDbContext _context;

        public StockRepository(AppDbContext context)
        {
            _context = context;
        }

        private IQueryable<Stock> WithDetails()
        {
            return _context.Stocks
                .Include(s => s.ProductVariant)
                .ThenInclude(v => v!.Product)
                .Include(s => s.Branch);
        }

        public async Task<Stock?> GetStockById(int id)
        {
            return await WithDetails().FirstOrDefaultAsync(s => s.Id == id);
        }

        public async Task<IEnumerable<Stock>> GetStocksByBranchId(int branchId)
        {
            return await WithDetails().Where(s => s.BranchId == branchId).ToListAsync();
        }

        public async Task<IEnumerable<Stock>> GetStocksByProductId(int productId)
        {
            return await WithDetails().Where(s => s.ProductVariant!.ProductId == productId).ToListAsync();
        }

        public async Task<Stock?> GetStockByVariantAndBranch(int variantId, int branchId)
        {
            return await WithDetails().FirstOrDefaultAsync(s => s.ProductVariantId == variantId && s.BranchId == branchId);
        }

        public async Task<IEnumerable<Stock>> GetLowStocksByBranchId(int branchId, int threshold)
        {
            return await WithDetails().Where(s => s.BranchId == branchId && s.Quantity <= threshold).ToListAsync();
        }

        public async Task CreateStock(Stock stock)
        {
            await _context.Stocks.AddAsync(stock);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateStock(Stock stock)
        {
            // Already tracked: saves only the changed columns
            await _context.SaveChangesAsync();
        }

        public async Task<bool> TryDeductStock(int variantId, int branchId, int quantity)
        {
            return await _context.Stocks
                .Where(s => s.ProductVariantId == variantId && s.BranchId == branchId && s.Quantity >= quantity)
                .ExecuteUpdateAsync(u => u.SetProperty(s => s.Quantity, s => s.Quantity - quantity)) == 1;
        }

        public async Task<bool> TryAddStock(int variantId, int branchId, int quantity, int maxQuantity)
        {
            var highestStart = maxQuantity - quantity;
            return await _context.Stocks
                .Where(s => s.ProductVariantId == variantId && s.BranchId == branchId && s.Quantity <= highestStart)
                .ExecuteUpdateAsync(u => u.SetProperty(s => s.Quantity, s => s.Quantity + quantity)) == 1;
        }

        public async Task Reload(Stock stock)
        {
            await _context.Entry(stock).ReloadAsync();
        }
    }
}
