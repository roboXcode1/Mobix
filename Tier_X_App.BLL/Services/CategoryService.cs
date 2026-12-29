using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class CategoryService : ICategoryService
    {
        private readonly ICategoryRepository _repo;
        private readonly IMapper _mapper;

        public CategoryService(ICategoryRepository repo, IMapper mapper)
        {
            _repo = repo;
            _mapper = mapper;
        }

        public async Task<List<CategoryDto>> GetCategories()
        {
            return _mapper.Map<List<CategoryDto>>(await _repo.GetCategories());
        }

        public async Task<CategoryDto> GetCategoryById(int id)
        {
            return _mapper.Map<CategoryDto>(await Find(id));
        }

        public async Task<List<CategoryDto>> SearchCategories(string keyword)
        {
            return _mapper.Map<List<CategoryDto>>(await _repo.SearchCategories(keyword));
        }

        public async Task<CategoryDto> CreateCategory(CreateCategoryDto dto)
        {
            var category = new Category { Name = await UniqueName(dto.Name, null) };
            await _repo.CreateCategory(category);
            return _mapper.Map<CategoryDto>(category);
        }

        public async Task UpdateCategory(int id, UpdateCategoryDto dto)
        {
            var existing = await Find(id);
            existing.Name = await UniqueName(dto.Name, id);
            await _repo.UpdateCategory(existing);
        }

        public async Task DeleteCategory(int id)
        {
            var existing = await Find(id);

            if (await _repo.HasProducts(id))
                throw new ConflictException("Cannot delete category because it is referenced by existing products");

            await _repo.DeleteCategory(existing);
        }

        private async Task<Category> Find(int id) =>
            await _repo.GetCategoryById(id) ?? throw new NotFoundException("Category not found");

        private async Task<string> UniqueName(string name, int? ownId)
        {
            if (string.IsNullOrWhiteSpace(name))
                throw new BadRequestException("Category name is required");

            var duplicate = await _repo.GetCategoryByName(name.Trim());
            if (duplicate != null && duplicate.Id != ownId)
                throw new ConflictException("Category name already exists");

            return name.Trim();
        }
    }
}
