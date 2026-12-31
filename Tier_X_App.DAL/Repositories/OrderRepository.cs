using Microsoft.EntityFrameworkCore;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public class OrderRepository : IOrderRepository
    {
        private readonly AppDbContext _context;

        public OrderRepository(AppDbContext context)
        {
            _context = context;
        }

        private IQueryable<Order> WithDetails()
        {
            return _context.Orders.AsNoTracking()
                .Include(o => o.Customer)
                .Include(o => o.Branch)
                .Include(o => o.Employee)
                .ThenInclude(e => e!.User)
                .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.ProductVariant)
                .ThenInclude(v => v!.Product)
                .Include(o => o.Payments)
                .AsSplitQuery();
        }

        public async Task<Order?> GetOrderById(int id)
        {
            return await WithDetails().FirstOrDefaultAsync(o => o.Id == id);
        }

        public async Task<IEnumerable<Order>> GetOrdersByCustomerId(string customerId)
        {
            return await WithDetails()
                .Where(o => o.CustomerId == customerId)
                .OrderByDescending(o => o.OrderDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<Order>> GetOrdersByBranchId(int branchId)
        {
            return await WithDetails()
                .Where(o => o.BranchId == branchId)
                .OrderByDescending(o => o.OrderDate)
                .ToListAsync();
        }

        public async Task<IEnumerable<Order>> GetSalesByEmployeeId(int employeeId, int branchId, DateTime since)
        {
            return await WithDetails()
                .Where(o => o.EmployeeId == employeeId && o.BranchId == branchId && o.OrderDate >= since)
                .OrderByDescending(o => o.OrderDate)
                .ToListAsync();
        }

        public async Task CreateOrder(Order order)
        {
            await _context.Orders.AddAsync(order);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> TryChangeStatus(int id, OrderStatus fromStatus, OrderStatus toStatus)
        {
            return await _context.Orders
                .Where(o => o.Id == id && o.Status == fromStatus)
                .ExecuteUpdateAsync(u => u.SetProperty(o => o.Status, toStatus)) == 1;
        }

        public async Task<bool> TryLockOpenOrder(int id)
        {
            return await _context.Orders
                .Where(o => o.Id == id && o.Status != OrderStatus.Cancelled && o.Status != OrderStatus.Rejected)
                .ExecuteUpdateAsync(u => u.SetProperty(o => o.Status, o => o.Status)) == 1;
        }
    }
}
