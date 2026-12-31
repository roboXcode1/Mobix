namespace Tier_X_App.BLL.DTOs
{
    public class CustomerDashboardDto
    {
        public int TotalOrders { get; set; }
        public int PendingOrders { get; set; }
        public int CompletedOrders { get; set; }
        public int CartItemCount { get; set; }
        public List<OrderDto> RecentOrders { get; set; } = new();
        public List<PaymentDto> RecentPayments { get; set; } = new();
    }

    public class EmployeeDashboardDto
    {
        public int BranchId { get; set; }
        public int TotalProducts { get; set; }
        public int TotalBranchStockQuantity { get; set; }
        public int LowStockProductCount { get; set; }
        public int PendingOrderCount { get; set; }
        public int ProcessingOrderCount { get; set; }
        public int DeliveredOrderCount { get; set; }
        public decimal TotalBranchSales { get; set; }
        public List<OrderDto> RecentOrders { get; set; } = new();
    }

    // For Sales Employees: their own sales and the branch's open work, never its revenue
    public class SalesDashboardDto
    {
        public decimal MySalesToday { get; set; }
        public int MyOrdersToday { get; set; }
        public int PendingOrderCount { get; set; }
        public int LowStockProductCount { get; set; }
        public List<OrderDto> RecentOrders { get; set; } = new();
    }

    public class BranchManagerDashboardDto
    {
        public int BranchId { get; set; }
        public int TotalBranchEmployees { get; set; }
        public int TotalBranchStockQuantity { get; set; }
        public List<StockDto> LowStockProducts { get; set; } = new();
        public int TotalBranchOrders { get; set; }
        public Dictionary<string, int> OrderStatusBreakdown { get; set; } = new();
        public decimal TotalBranchSales { get; set; }
        public decimal DeliveredSales { get; set; }
    }
}
