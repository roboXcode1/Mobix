using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public interface IStockRepository
    {
        Task<IEnumerable<Stock>> GetStocks();
        Task<Stock?> GetStockById(int id);
        Task<IEnumerable<Stock>> GetStocksByBranchId(int branchId);
        Task<IEnumerable<Stock>> GetStocksByProductId(int productId);
        Task<Stock?> GetStockByProductAndBranch(int productId, int branchId);
        Task<IEnumerable<Stock>> GetLowStocksByBranchId(int branchId, int threshold);
        Task CreateStock(Stock stock);
        Task UpdateStock(Stock stock);
        Task DeleteStock(Stock stock);

        // Single UPDATE statements, so simultaneous requests can't overwrite each other. False = not possible.
        Task<bool> TryDeductStock(int productId, int branchId, int quantity);
        Task<bool> TryAddStock(int productId, int branchId, int quantity, int maxQuantity);

        Task Reload(Stock stock);
    }
}
