using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IBrandService
    {
        Task<List<BrandDto>> GetBrands();
        Task<BrandDto> GetBrandById(int id);
        Task<List<BrandDto>> SearchBrands(string keyword);
        Task<BrandDto> CreateBrand(CreateBrandDto dto);
        Task UpdateBrand(int id, UpdateBrandDto dto);
        Task DeleteBrand(int id);
    }
}
