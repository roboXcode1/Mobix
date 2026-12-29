using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IProductService
    {
        Task<List<ProductDto>> GetProducts();
        Task<ProductDto> GetProductById(int id);
        Task<List<ProductDto>> SearchProducts(string? keyword, int? brandId, int? categoryId);
        Task<ProductDto> CreateProduct(CreateProductDto dto);
        Task UpdateProduct(int id, UpdateProductDto dto);
        Task DeleteProduct(int id);
    }
}
