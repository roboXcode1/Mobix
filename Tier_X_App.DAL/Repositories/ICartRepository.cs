using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public interface ICartRepository
    {
        // Untracked, with items, variants and products
        Task<Cart?> GetActiveCartByCustomerId(string customerId);
        // False if the customer got an active cart in the meantime
        Task<bool> TryCreateCart(Cart cart);
        // Locks the cart row until the transaction ends. False = the cart is no longer active.
        Task<bool> TryLockActiveCart(int cartId);
        // Marks an active cart as completed. False = someone else already did.
        Task<bool> TryCompleteCart(int cartId);
    }
}
