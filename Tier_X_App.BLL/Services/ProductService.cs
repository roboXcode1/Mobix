using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class ProductService : IProductService
    {
        private readonly IProductRepository _repo;
        private readonly IProductVariantRepository _variantRepo;
        private readonly IBrandRepository _brandRepo;
        private readonly ICategoryRepository _categoryRepo;
        private readonly IMapper _mapper;

        public ProductService(
            IProductRepository repo,
            IProductVariantRepository variantRepo,
            IBrandRepository brandRepo,
            ICategoryRepository categoryRepo,
            IMapper mapper)
        {
            _repo = repo;
            _variantRepo = variantRepo;
            _brandRepo = brandRepo;
            _categoryRepo = categoryRepo;
            _mapper = mapper;
        }

        public async Task<List<ProductDto>> GetProducts(bool includeInactive)
        {
            return _mapper.Map<List<ProductDto>>(await _repo.GetProducts(includeInactive));
        }

        public async Task<ProductDto> GetProductById(int id, bool includeInactive)
        {
            var product = await Find(id);
            if (!product.IsActive && !includeInactive)
                throw new NotFoundException("Product not found");

            return _mapper.Map<ProductDto>(product);
        }

        public async Task<List<ProductDto>> SearchProducts(string? keyword, int? brandId, int? categoryId)
        {
            return _mapper.Map<List<ProductDto>>(await _repo.SearchProducts(keyword, brandId, categoryId));
        }

        public async Task<ProductDto> CreateProduct(CreateProductDto dto)
        {
            await Validate(dto);

            if (dto.Variants == null || dto.Variants.Count == 0)
                throw new BadRequestException("A product needs at least one variant");

            var product = new Product();
            Apply(product, dto);

            var skus = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var fields in dto.Variants)
            {
                var variant = new ProductVariant();
                VariantRules.Apply(variant, fields);

                if (!skus.Add(variant.SKU) || await _variantRepo.SkuExists(variant.SKU, null))
                    throw new ConflictException($"SKU '{variant.SKU}' is already used");

                product.Variants.Add(variant);
            }

            await _repo.CreateProduct(product);
            return await GetProductById(product.Id, true);
        }

        public async Task UpdateProduct(int id, UpdateProductDto dto)
        {
            var existing = await Find(id);
            await Validate(dto);

            Apply(existing, dto);
            await _repo.UpdateProduct(existing);
        }

        public async Task SetActive(int id, bool isActive)
        {
            var existing = await Find(id);
            existing.IsActive = isActive;
            await _repo.UpdateProduct(existing);
        }

        public async Task DeleteProduct(int id)
        {
            var existing = await Find(id);

            if (await _repo.HasOrderItems(id))
                throw new ConflictException("Cannot delete product with existing order history");

            if (await _repo.HasStocks(id))
                throw new ConflictException("Cannot delete product because branches have stock records for it");

            if (await _repo.HasCartItems(id))
                throw new ConflictException("Cannot delete product because it is in a customer's cart");

            await _repo.DeleteProduct(existing);
        }

        private async Task<Product> Find(int id) =>
            await _repo.GetProductById(id) ?? throw new NotFoundException("Product not found");

        private async Task Validate(UpdateProductDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
                throw new BadRequestException("Product name is required");
            if (string.IsNullOrWhiteSpace(dto.Model))
                throw new BadRequestException("Product model is required");

            if (await _brandRepo.GetBrandById(dto.BrandId) == null)
                throw new NotFoundException("Brand not found");

            if (await _categoryRepo.GetCategoryById(dto.CategoryId) == null)
                throw new NotFoundException("Category not found");
        }

        private static void Apply(Product product, UpdateProductDto dto)
        {
            product.Name = dto.Name.Trim();
            product.Model = dto.Model.Trim();
            product.Description = dto.Description;
            product.ImageUrl = dto.ImageUrl;
            product.BrandId = dto.BrandId;
            product.CategoryId = dto.CategoryId;
        }
    }
}
