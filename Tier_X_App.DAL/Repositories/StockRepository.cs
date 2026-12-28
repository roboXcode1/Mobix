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

        public async Task<IEnumerable<Stock>> GetStocks()
        {
            return await _context.Stocks
                .Include(s => s.Product)
                .Include(s => s.Branch)
                .ToListAsync();
        }

        public async Task<Stock?> GetStockById(int id)
        {
            return await _context.Stocks
                .Include(s => s.Product)
                .Include(s => s.Branch)
                .FirstOrDefaultAsync(s => s.Id == id);
        }

        public async Task<IEnumerable<Stock>> GetStocksByBranchId(int branchId)
        {
            return await _context.Stocks
                .Include(s => s.Product)
                .Include(s => s.Branch)
                .Where(s => s.BranchId == branchId)
                .ToListAsync();
        }

        public async Task<IEnumerable<Stock>> GetStocksByProductId(int productId)
        {
            return await _context.Stocks
                .Include(s => s.Product)
                .Include(s => s.Branch)
                .Where(s => s.ProductId == productId)
                .ToListAsync();
        }

        public async Task<Stock?> GetStockByProductAndBranch(int productId, int branchId)
        {
            return await _context.Stocks
                .Include(s => s.Product)
                .Include(s => s.Branch)
                .FirstOrDefaultAsync(s => s.ProductId == productId && s.BranchId == branchId);
        }

        public async Task<IEnumerable<Stock>> GetLowStocksByBranchId(int branchId, int threshold)
        {
            return await _context.Stocks
                .Include(s => s.Product)
                .Include(s => s.Branch)
                .Where(s => s.BranchId == branchId && s.Quantity <= threshold)
                .ToListAsync();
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

        public async Task DeleteStock(Stock stock)
        {
            _context.Stocks.Remove(stock);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> TryDeductStock(int productId, int branchId, int quantity)
        {
            return await _context.Stocks
                .Where(s => s.ProductId == productId && s.BranchId == branchId && s.Quantity >= quantity)
                .ExecuteUpdateAsync(u => u.SetProperty(s => s.Quantity, s => s.Quantity - quantity)) == 1;
        }

        public async Task<bool> TryAddStock(int productId, int branchId, int quantity, int maxQuantity)
        {
            var highestStart = maxQuantity - quantity;
            return await _context.Stocks
                .Where(s => s.ProductId == productId && s.BranchId == branchId && s.Quantity <= highestStart)
                .ExecuteUpdateAsync(u => u.SetProperty(s => s.Quantity, s => s.Quantity + quantity)) == 1;
        }

        public async Task Reload(Stock stock)
        {
            await _context.Entry(stock).ReloadAsync();
        }
    }
}
