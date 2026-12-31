using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class ProductVariantService : IProductVariantService
    {
        private readonly IProductVariantRepository _repo;
        private readonly IProductRepository _productRepo;
        private readonly IMapper _mapper;

        public ProductVariantService(IProductVariantRepository repo, IProductRepository productRepo, IMapper mapper)
        {
            _repo = repo;
            _productRepo = productRepo;
            _mapper = mapper;
        }

        public async Task<List<ProductVariantDto>> GetVariants(int? productId, bool includeInactive)
        {
            return _mapper.Map<List<ProductVariantDto>>((await _repo.GetVariants(productId)).Where(v => includeInactive || v.Product!.IsActive));
        }

        public async Task<ProductVariantDto> GetVariantById(int id, bool includeInactive)
        {
            var variant = await Find(id);
            if (!variant.Product!.IsActive && !includeInactive)
                throw new NotFoundException("Product variant not found");

            return _mapper.Map<ProductVariantDto>(variant);
        }

        public async Task<ProductVariantDto> CreateVariant(CreateProductVariantDto dto)
        {
            if (await _productRepo.GetProductById(dto.ProductId) == null)
                throw new NotFoundException("Product not found");

            var variant = new ProductVariant { ProductId = dto.ProductId };
            VariantRules.Apply(variant, dto);
            await EnsureSkuFree(variant.SKU, null);

            await _repo.CreateVariant(variant);
            return await GetVariantById(variant.Id, true);
        }

        public async Task UpdateVariant(int id, UpdateProductVariantDto dto)
        {
            var existing = await Find(id);
            VariantRules.Apply(existing, dto);
            await EnsureSkuFree(existing.SKU, id);

            await _repo.UpdateVariant(existing);
        }

        public async Task DeleteVariant(int id)
        {
            var existing = await Find(id);

            if (await _repo.HasOrderItems(id))
                throw new ConflictException("Cannot delete a variant with existing order history");
            if (await _repo.HasStocks(id))
                throw new ConflictException("Cannot delete a variant that branches have stock records for");
            if (await _repo.HasCartItems(id))
                throw new ConflictException("Cannot delete a variant that is in a customer's cart");
            if (await _repo.CountByProduct(existing.ProductId) <= 1)
                throw new ConflictException("A product needs at least one variant. Delete the product instead");

            await _repo.DeleteVariant(existing);
        }

        private async Task<ProductVariant> Find(int id) =>
            await _repo.GetVariantById(id) ?? throw new NotFoundException("Product variant not found");

        private async Task EnsureSkuFree(string sku, int? ownId)
        {
            if (await _repo.SkuExists(sku, ownId))
                throw new ConflictException($"SKU '{sku}' is already used");
        }
    }
}
