using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public interface IBrandRepository
    {
        Task<IEnumerable<Brand>> GetBrands();
        Task<Brand?> GetBrandById(int id);
        Task<Brand?> GetBrandByName(string name);
        Task<IEnumerable<Brand>> SearchBrands(string keyword);
        Task<bool> HasProducts(int brandId);
        Task CreateBrand(Brand brand);
        Task UpdateBrand(Brand brand);
        Task DeleteBrand(Brand brand);
    }
}
