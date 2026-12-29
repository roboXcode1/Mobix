using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface ICartService
    {
        Task<CartDto> GetCart(string customerId);
        Task<CartDto> AddItem(string customerId, AddCartItemDto dto);
        Task UpdateItemQuantity(string customerId, int cartItemId, UpdateCartItemDto dto);
        Task RemoveItem(string customerId, int cartItemId);
        Task ClearCart(string customerId);
    }
}
