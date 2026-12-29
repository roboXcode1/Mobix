using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public interface IStockRepository
    {
        Task<Stock?> GetStockById(int id);
        Task<IEnumerable<Stock>> GetStocksByBranchId(int branchId);
        Task<IEnumerable<Stock>> GetStocksByProductId(int productId);
        Task<Stock?> GetStockByVariantAndBranch(int variantId, int branchId);
        Task<IEnumerable<Stock>> GetLowStocksByBranchId(int branchId, int threshold);
        Task CreateStock(Stock stock);
        Task UpdateStock(Stock stock);

        // Single UPDATE statements, so simultaneous requests can't overwrite each other. False = not possible.
        Task<bool> TryDeductStock(int variantId, int branchId, int quantity);
        Task<bool> TryAddStock(int variantId, int branchId, int quantity, int maxQuantity);

        Task Reload(Stock stock);
    }
}
