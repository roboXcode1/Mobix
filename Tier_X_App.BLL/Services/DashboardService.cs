using Tier_X_App.BLL.DTOs;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class DashboardService : IDashboardService
    {
        private readonly IOrderService _orders;
        private readonly IPaymentService _payments;
        private readonly IStockService _stocks;
        private readonly IEmployeeService _employees;
        private readonly ICartRepository _cartRepo;
        private readonly IProductRepository _productRepo;

        public DashboardService(
            IOrderService orders,
            IPaymentService payments,
            IStockService stocks,
            IEmployeeService employees,
            ICartRepository cartRepo,
            IProductRepository productRepo)
        {
            _orders = orders;
            _payments = payments;
            _stocks = stocks;
            _employees = employees;
            _cartRepo = cartRepo;
            _productRepo = productRepo;
        }

        public async Task<CustomerDashboardDto> GetCustomerDashboard(string customerId)
        {
            var orders = await _orders.GetOrdersByCustomerId(customerId);
            var cart = await _cartRepo.GetActiveCartByCustomerId(customerId);
            var payments = await _payments.GetPaymentsByCustomerId(customerId);

            return new CustomerDashboardDto
            {
                TotalOrders = orders.Count,
                PendingOrders = Count(orders, OrderStatus.Pending),
                CompletedOrders = Count(orders, OrderStatus.Delivered),
                CartItemCount = cart?.CartItems.Sum(i => i.Quantity) ?? 0,
                RecentOrders = orders.Take(5).ToList(),
                RecentPayments = payments.Take(5).ToList()
            };
        }

        public async Task<EmployeeDashboardDto> GetEmployeeDashboard(int branchId)
        {
            var stocks = await _stocks.GetStocksByBranchId(branchId);
            var lowStocks = await _stocks.GetLowStocksByBranchId(branchId);
            var orders = await _orders.GetOrdersByBranchId(branchId);

            return new EmployeeDashboardDto
            {
                BranchId = branchId,
                TotalProducts = await _productRepo.CountProducts(),
                TotalBranchStockQuantity = stocks.Sum(s => s.Quantity),
                LowStockProductCount = lowStocks.Count,
                PendingOrderCount = Count(orders, OrderStatus.Pending),
                ProcessingOrderCount = Count(orders, OrderStatus.Processing),
                DeliveredOrderCount = Count(orders, OrderStatus.Delivered),
                TotalBranchSales = Sales(orders),
                RecentOrders = orders.Take(5).ToList()
            };
        }

        public async Task<SalesDashboardDto> GetSalesDashboard(UserDto employee)
        {
            var branchId = employee.BranchId!.Value;
            var mine = await _orders.GetMySales(employee, "today");
            var orders = await _orders.GetOrdersByBranchId(branchId);

            return new SalesDashboardDto
            {
                MySalesToday = mine.TotalSales,
                MyOrdersToday = mine.OrderCount,
                PendingOrderCount = Count(orders, OrderStatus.Pending),
                LowStockProductCount = (await _stocks.GetLowStocksByBranchId(branchId)).Count,
                RecentOrders = orders.Take(5).ToList()
            };
        }

        public async Task<BranchManagerDashboardDto> GetBranchManagerDashboard(int branchId)
        {
            var employees = await _employees.GetEmployeesByBranchId(branchId);
            var stocks = await _stocks.GetStocksByBranchId(branchId);
            var orders = await _orders.GetOrdersByBranchId(branchId);

            return new BranchManagerDashboardDto
            {
                BranchId = branchId,
                TotalBranchEmployees = employees.Count,
                TotalBranchStockQuantity = stocks.Sum(s => s.Quantity),
                LowStockProducts = await _stocks.GetLowStocksByBranchId(branchId),
                TotalBranchOrders = orders.Count,
                OrderStatusBreakdown = orders.GroupBy(o => o.Status).ToDictionary(g => g.Key, g => g.Count()),
                TotalBranchSales = Sales(orders),
                DeliveredSales = SalesTotals.WithoutRefunds(orders.Where(o => o.Status == nameof(OrderStatus.Delivered)))
            };
        }

        private static int Count(List<OrderDto> orders, OrderStatus status) =>
            orders.Count(o => o.Status == status.ToString());

        private static decimal Sales(List<OrderDto> orders) =>
            SalesTotals.WithoutRefunds(orders.Where(o => o.Status != nameof(OrderStatus.Cancelled) && o.Status != nameof(OrderStatus.Rejected)));
    }
}
