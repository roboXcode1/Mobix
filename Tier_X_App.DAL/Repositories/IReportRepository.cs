using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    // One branch's period and the one just before it, in UTC. The offset turns stored times into the showroom's own days.
    // Totals are grouped by day of the month (1-31), or by month of the year (1-12).
    public record ReportRange(int BranchId, DateTime PreviousFrom, DateTime From, DateTime To, double OffsetHours, bool ByDay);

    // The groups hold both periods, so that one query is enough. Current = not the previous period.
    public record OrderGroup(bool Current, int Group, OrderStatus Status, int Orders);
    // OnClosed: the order was cancelled or rejected
    public record PaymentGroup(bool Current, int Group, PaymentStatus Status, PaymentMethod Method, decimal Amount, int Payments,
        int WithoutDate, int OnClosedOrders, decimal OnClosedOrdersAmount);
    public record PaidOrderGroup(bool Current, int Group, int Orders, decimal Value);
    public record UnitGroup(bool Current, int Group, int Units);
    public record ProductSales(int ProductId, string Name, string Model, decimal Sales, int Units);
    public record CategorySales(int CategoryId, string Name, decimal Sales, int Units);
    public record LowStockSale(string Name, string Color, string? RAM, string? Storage, int Units, int Left);

    // Read-only. Orders are dated by when they were placed, payments by when they were paid;
    // a payment without a paid date takes its order's date. A paid order is one whose Paid
    // payments cover its total, dated by the last of them.
    public interface IReportRepository
    {
        Task<List<OrderGroup>> GetOrders(ReportRange range);
        // Paid and Refunded payments only
        Task<List<PaymentGroup>> GetPayments(ReportRange range);
        Task<List<PaidOrderGroup>> GetPaidOrders(ReportRange range);
        Task<List<UnitGroup>> GetUnits(ReportRange range);

        // These are about the current period only
        Task<List<ProductSales>> GetTopProducts(ReportRange range, int count);
        Task<List<CategorySales>> GetCategories(ReportRange range);
        // Variants sold in the period that are at or below the threshold now
        Task<List<LowStockSale>> GetLowStockSales(ReportRange range, int threshold, int count);
    }
}
