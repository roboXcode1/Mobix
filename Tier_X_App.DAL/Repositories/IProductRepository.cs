using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public interface IProductRepository
    {
        // Products come with their brand, category, variants and each variant's stock per branch
        Task<IEnumerable<Product>> GetProducts(bool includeInactive);
        Task<Product?> GetProductById(int id);
        Task<IEnumerable<Product>> SearchProducts(string? keyword, int? brandId, int? categoryId);
        Task<int> CountProducts();
        Task CreateProduct(Product product);
        Task UpdateProduct(Product product);
        Task DeleteProduct(Product product);

        Task<bool> HasOrderItems(int productId);
        Task<bool> HasStocks(int productId);
        Task<bool> HasCartItems(int productId);
    }
}
