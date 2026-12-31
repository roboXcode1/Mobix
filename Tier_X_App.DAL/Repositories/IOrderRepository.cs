using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public interface IOrderRepository
    {
        Task<Order?> GetOrderById(int id);
        Task<IEnumerable<Order>> GetOrdersByCustomerId(string customerId);
        Task<IEnumerable<Order>> GetOrdersByBranchId(int branchId);
        // In-store sales the employee recorded since the given UTC time
        Task<IEnumerable<Order>> GetSalesByEmployeeId(int employeeId, int branchId, DateTime since);
        // Saves the order together with its items
        Task CreateOrder(Order order);

        // Changes the status only if it is still the expected one
        Task<bool> TryChangeStatus(int id, OrderStatus fromStatus, OrderStatus toStatus);
        // Locks the order row until the transaction ends. False = the order is cancelled or rejected.
        Task<bool> TryLockOpenOrder(int id);
    }
}
