using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public interface IProductVariantRepository
    {
        // Variants come with their product and their stock per branch
        Task<IEnumerable<ProductVariant>> GetVariants(int? productId);
        Task<ProductVariant?> GetVariantById(int id);
        // Untracked, so prices are read fresh from the database
        Task<List<ProductVariant>> GetVariantsByIds(IReadOnlyCollection<int> ids);
        Task<bool> SkuExists(string sku, int? exceptId);
        Task<int> CountByProduct(int productId);
        Task CreateVariant(ProductVariant variant);
        Task UpdateVariant(ProductVariant variant);
        Task DeleteVariant(ProductVariant variant);

        Task<bool> HasOrderItems(int variantId);
        Task<bool> HasStocks(int variantId);
        Task<bool> HasCartItems(int variantId);
    }
}
