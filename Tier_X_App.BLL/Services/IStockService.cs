using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IStockService
    {
        Task<List<StockDto>> GetStocksByBranchId(int branchId);
        Task<List<StockDto>> GetStocksByProductId(int productId, bool includeInactive);
        Task<List<StockDto>> GetLowStocksByBranchId(int branchId, int threshold = 5);
        Task<StockDto> AddOrCreateStock(int branchId, AddStockDto dto);
        Task UpdateStockQuantity(int stockId, int branchId, UpdateStockQuantityDto dto);
    }
}
