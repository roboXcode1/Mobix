using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface ICategoryService
    {
        Task<List<CategoryDto>> GetCategories();
        Task<CategoryDto> GetCategoryById(int id);
        Task<List<CategoryDto>> SearchCategories(string keyword);
        Task<CategoryDto> CreateCategory(CreateCategoryDto dto);
        Task UpdateCategory(int id, UpdateCategoryDto dto);
        Task DeleteCategory(int id);
    }
}
