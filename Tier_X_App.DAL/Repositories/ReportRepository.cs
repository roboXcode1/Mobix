using Microsoft.EntityFrameworkCore;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public class ReportRepository : IReportRepository
    {
        private readonly AppDbContext _context;

        public ReportRepository(AppDbContext context)
        {
            _context = context;
        }

        private class PaidOrder
        {
            public int Id { get; set; }
            public decimal Total { get; set; }
            public DateTime Date { get; set; }
        }

        private IQueryable<PaidOrder> PaidOrders(int branchId, DateTime since, DateTime until)
        {
            var paid = _context.Payments
                .Where(p => p.Order!.BranchId == branchId && p.Status == PaymentStatus.Paid)
                .GroupBy(p => p.OrderId)
                .Select(g => new { OrderId = g.Key, Amount = g.Sum(p => p.Amount), Date = g.Max(p => p.PaidAt ?? p.Order!.OrderDate) });

            return from p in paid
                   join o in _context.Orders on p.OrderId equals o.Id
                   where p.Amount >= o.TotalAmount && p.Date >= since && p.Date < until
                   select new PaidOrder { Id = o.Id, Total = o.TotalAmount, Date = p.Date };
        }

        private IQueryable<OrderItem> SoldItems(ReportRange range)
        {
            return from o in PaidOrders(range.BranchId, range.From, range.To)
                   join i in _context.OrderItems on o.Id equals i.OrderId
                   select i;
        }

        public async Task<List<OrderGroup>> GetOrders(ReportRange range)
        {
            return await _context.Orders
                .Where(o => o.BranchId == range.BranchId && o.OrderDate >= range.PreviousFrom && o.OrderDate < range.To)
                .Select(o => new { o.Status, Current = o.OrderDate >= range.From, LocalDate = o.OrderDate.AddHours(range.OffsetHours) })
                .GroupBy(o => new { o.Current, Group = range.ByDay ? o.LocalDate.Day : o.LocalDate.Month, o.Status })
                .Select(g => new OrderGroup(g.Key.Current, g.Key.Group, g.Key.Status, g.Count()))
                .ToListAsync();
        }

        public async Task<List<PaymentGroup>> GetPayments(ReportRange range)
        {
            return await _context.Payments
                .Where(p => p.Order!.BranchId == range.BranchId && (p.Status == PaymentStatus.Paid || p.Status == PaymentStatus.Refunded))
                .Select(p => new
                {
                    p.Status, p.PaymentMethod, p.Amount,
                    Date = p.PaidAt ?? p.Order!.OrderDate,
                    WithoutDate = p.PaidAt == null ? 1 : 0,
                    OnClosed = p.Order!.Status == OrderStatus.Cancelled || p.Order.Status == OrderStatus.Rejected ? 1 : 0
                })
                .Where(p => p.Date >= range.PreviousFrom && p.Date < range.To)
                .Select(p => new { p.Status, p.PaymentMethod, p.Amount, p.WithoutDate, p.OnClosed, Current = p.Date >= range.From, LocalDate = p.Date.AddHours(range.OffsetHours) })
                .GroupBy(p => new { p.Current, Group = range.ByDay ? p.LocalDate.Day : p.LocalDate.Month, p.Status, p.PaymentMethod })
                .Select(g => new PaymentGroup(g.Key.Current, g.Key.Group, g.Key.Status, g.Key.PaymentMethod, g.Sum(p => p.Amount), g.Count(),
                    g.Sum(p => p.WithoutDate), g.Sum(p => p.OnClosed), g.Sum(p => p.Amount * p.OnClosed)))
                .ToListAsync();
        }

        public async Task<List<PaidOrderGroup>> GetPaidOrders(ReportRange range)
        {
            return await PaidOrders(range.BranchId, range.PreviousFrom, range.To)
                .Select(o => new { o.Total, Current = o.Date >= range.From, LocalDate = o.Date.AddHours(range.OffsetHours) })
                .GroupBy(o => new { o.Current, Group = range.ByDay ? o.LocalDate.Day : o.LocalDate.Month })
                .Select(g => new PaidOrderGroup(g.Key.Current, g.Key.Group, g.Count(), g.Sum(o => o.Total)))
                .ToListAsync();
        }

        public async Task<List<UnitGroup>> GetUnits(ReportRange range)
        {
            return await (from o in PaidOrders(range.BranchId, range.PreviousFrom, range.To)
                          join i in _context.OrderItems on o.Id equals i.OrderId
                          select new { i.Quantity, Current = o.Date >= range.From, LocalDate = o.Date.AddHours(range.OffsetHours) })
                .GroupBy(i => new { i.Current, Group = range.ByDay ? i.LocalDate.Day : i.LocalDate.Month })
                .Select(g => new UnitGroup(g.Key.Current, g.Key.Group, g.Sum(i => i.Quantity)))
                .ToListAsync();
        }

        public async Task<List<ProductSales>> GetTopProducts(ReportRange range, int count)
        {
            return await SoldItems(range)
                .GroupBy(i => new { i.ProductVariant!.ProductId, i.ProductVariant.Product!.Name, i.ProductVariant.Product.Model })
                .Select(g => new { g.Key, Sales = g.Sum(i => i.UnitPrice * i.Quantity), Units = g.Sum(i => i.Quantity) })
                .OrderByDescending(p => p.Sales).ThenByDescending(p => p.Units).ThenBy(p => p.Key.ProductId)
                .Take(count)
                .Select(p => new ProductSales(p.Key.ProductId, p.Key.Name, p.Key.Model, p.Sales, p.Units))
                .ToListAsync();
        }

        public async Task<List<CategorySales>> GetCategories(ReportRange range)
        {
            return await SoldItems(range)
                .GroupBy(i => new { i.ProductVariant!.Product!.CategoryId, i.ProductVariant.Product.Category!.Name })
                .Select(g => new { g.Key, Sales = g.Sum(i => i.UnitPrice * i.Quantity), Units = g.Sum(i => i.Quantity) })
                .OrderByDescending(c => c.Sales).ThenBy(c => c.Key.CategoryId)
                .Select(c => new CategorySales(c.Key.CategoryId, c.Key.Name, c.Sales, c.Units))
                .ToListAsync();
        }

        public async Task<List<LowStockSale>> GetLowStockSales(ReportRange range, int threshold, int count)
        {
            var sold = SoldItems(range)
                .GroupBy(i => i.ProductVariantId)
                .Select(g => new { VariantId = g.Key, Units = g.Sum(i => i.Quantity) });

            return await (from s in _context.Stocks
                          join i in sold on s.ProductVariantId equals i.VariantId
                          where s.BranchId == range.BranchId && s.Quantity <= threshold && s.ProductVariant!.Product!.IsActive
                          orderby i.Units descending, s.Quantity, s.Id
                          select new LowStockSale(s.ProductVariant!.Product!.Name, s.ProductVariant.Color, s.ProductVariant.RAM,
                              s.ProductVariant.Storage, i.Units, s.Quantity))
                .Take(count)
                .ToListAsync();
        }
    }
}
