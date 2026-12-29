using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IOrderService
    {
        Task<OrderDto> GetOrder(int id, UserDto actor);
        Task<List<OrderDto>> GetOrdersByCustomerId(string customerId);
        Task<List<OrderDto>> GetOrdersByBranchId(int branchId);
        // Online order from the customer's active cart
        Task<OrderDto> Checkout(string customerId, CheckoutDto dto);
        // Sale made at the counter by an employee
        Task<OrderDto> CreateInStoreSale(UserDto employee, CreateInStoreSaleDto dto);
        Task UpdateOrderStatus(int orderId, UpdateOrderStatusDto dto, int employeeBranchId);
        Task CancelCustomerOrder(int orderId, string customerId);
    }
}
