using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class BrandService : IBrandService
    {
        private readonly IBrandRepository _repo;
        private readonly IMapper _mapper;

        public BrandService(IBrandRepository repo, IMapper mapper)
        {
            _repo = repo;
            _mapper = mapper;
        }

        public async Task<List<BrandDto>> GetBrands()
        {
            return _mapper.Map<List<BrandDto>>(await _repo.GetBrands());
        }

        public async Task<BrandDto> GetBrandById(int id)
        {
            return _mapper.Map<BrandDto>(await Find(id));
        }

        public async Task<List<BrandDto>> SearchBrands(string keyword)
        {
            return _mapper.Map<List<BrandDto>>(await _repo.SearchBrands(keyword));
        }

        public async Task<BrandDto> CreateBrand(CreateBrandDto dto)
        {
            var brand = new Brand { Name = await UniqueName(dto.Name, null) };
            await _repo.CreateBrand(brand);
            return _mapper.Map<BrandDto>(brand);
        }

        public async Task UpdateBrand(int id, UpdateBrandDto dto)
        {
            var existing = await Find(id);
            existing.Name = await UniqueName(dto.Name, id);
            await _repo.UpdateBrand(existing);
        }

        public async Task DeleteBrand(int id)
        {
            var existing = await Find(id);

            if (await _repo.HasProducts(id))
                throw new ConflictException("Cannot delete brand because it is referenced by existing products");

            await _repo.DeleteBrand(existing);
        }

        private async Task<Brand> Find(int id) =>
            await _repo.GetBrandById(id) ?? throw new NotFoundException("Brand not found");

        private async Task<string> UniqueName(string name, int? ownId)
        {
            if (string.IsNullOrWhiteSpace(name))
                throw new BadRequestException("Brand name is required");

            var duplicate = await _repo.GetBrandByName(name.Trim());
            if (duplicate != null && duplicate.Id != ownId)
                throw new ConflictException("Brand name already exists");

            return name.Trim();
        }
    }
}
