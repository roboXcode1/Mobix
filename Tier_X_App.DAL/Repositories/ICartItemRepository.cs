using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public interface ICartItemRepository
    {
        // With its cart
        Task<CartItem?> GetCartItemById(int id);
        Task<CartItem?> GetCartItemByCartAndVariant(int cartId, int variantId);
        Task<List<CartItem>> GetCartItemsByCartId(int cartId);
        Task CreateCartItem(CartItem cartItem);
        Task UpdateCartItem(CartItem cartItem);
        Task DeleteCartItem(CartItem cartItem);
        Task ClearCartItems(int cartId);
    }
}
