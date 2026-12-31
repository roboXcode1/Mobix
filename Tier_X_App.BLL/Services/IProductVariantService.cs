using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IProductVariantService
    {
        Task<List<ProductVariantDto>> GetVariants(int? productId, bool includeInactive);
        Task<ProductVariantDto> GetVariantById(int id, bool includeInactive);
        Task<ProductVariantDto> CreateVariant(CreateProductVariantDto dto);
        Task UpdateVariant(int id, UpdateProductVariantDto dto);
        Task DeleteVariant(int id);
    }
}
