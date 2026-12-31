using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class ReportService : IReportService
    {
        private const int FirstYear = 2000;
        private const int TopProducts = 5;
        private const int LowStockItems = 2;

        private readonly IReportRepository _repo;

        public ReportService(IReportRepository repo)
        {
            _repo = repo;
        }

        // What the database counted for one day or month
        private record Line(int Orders, int Cancelled, int PaidOrders, decimal PaidOrderValue, int Units, decimal NetSales, decimal Refunds);

        public async Task<ReportDto> GetReport(int branchId, string? period, int? year, int? month)
        {
            var today = ShopCalendar.Today(DateTime.UtcNow);
            var (monthly, start) = ReadPeriod(period, year, month, today);
            var end = Next(start, monthly);
            var previousStart = monthly ? start.AddMonths(-1) : start.AddYears(-1);

            var range = new ReportRange(branchId, ShopCalendar.StartOfDay(previousStart), ShopCalendar.StartOfDay(start),
                ShopCalendar.StartOfDay(end), ShopCalendar.Offset.TotalHours, monthly);

            var orders = await _repo.GetOrders(range);
            var allPayments = await _repo.GetPayments(range);
            var paidOrders = await _repo.GetPaidOrders(range);
            var units = await _repo.GetUnits(range);
            var payments = allPayments.Where(p => p.Current).ToList();
            var paid = payments.Where(p => p.Status == PaymentStatus.Paid).ToList();

            List<Line> Lines(bool current, DateOnly from) => Enumerable.Range(1, monthly ? DateTime.DaysInMonth(from.Year, from.Month) : 12).Select(i =>
            {
                var placed = orders.Where(o => o.Current == current && o.Group == i).ToList();
                var received = allPayments.Where(p => p.Current == current && p.Group == i).ToList();
                var sold = paidOrders.FirstOrDefault(o => o.Current == current && o.Group == i);
                return new Line(
                    placed.Sum(o => o.Orders),
                    placed.Where(o => o.Status == OrderStatus.Cancelled).Sum(o => o.Orders),
                    sold?.Orders ?? 0,
                    sold?.Value ?? 0,
                    units.FirstOrDefault(u => u.Current == current && u.Group == i)?.Units ?? 0,
                    received.Where(p => p.Status == PaymentStatus.Paid).Sum(p => p.Amount),
                    received.Where(p => p.Status == PaymentStatus.Refunded).Sum(p => p.Amount));
            }).ToList();

            var lines = Lines(true, start);
            var previousLines = Lines(false, previousStart);

            var report = new ReportDto
            {
                Period = monthly ? "monthly" : "annual",
                Start = start,
                End = end.AddDays(-1),
                PreviousStart = previousStart,
                InProgress = end > today,
                Totals = Fill(new ReportTotalsDto(), lines),
                PreviousTotals = Fill(new ReportTotalsDto(), previousLines),
                Rows = lines.Select((line, i) => Fill(new ReportRowDto
                {
                    Start = monthly ? start.AddDays(i) : start.AddMonths(i),
                    End = monthly ? start.AddDays(i) : start.AddMonths(i + 1).AddDays(-1)
                }, [line])).ToList(),
                PreviousNetSales = previousLines.Select(l => l.NetSales).ToList(),
                TopProducts = (await _repo.GetTopProducts(range, TopProducts)).Select(p => new ReportProductDto
                {
                    ProductId = p.ProductId, Name = p.Name, Model = p.Model, Sales = p.Sales, UnitsSold = p.Units
                }).ToList(),
                Categories = (await _repo.GetCategories(range)).Select(c => new ReportCategoryDto
                {
                    CategoryId = c.CategoryId, Name = c.Name, Sales = c.Sales, UnitsSold = c.Units
                }).ToList(),
                PaymentMethods = paid.GroupBy(p => p.Method).Select(g => new ReportPaymentMethodDto
                {
                    Method = g.Key.ToString(), Amount = g.Sum(p => p.Amount), Payments = g.Sum(p => p.Payments)
                }).OrderByDescending(m => m.Amount).ToList(),
                // In the order an order goes through them
                OrderStatuses = orders.Where(o => o.Current).GroupBy(o => o.Status).OrderBy(g => g.Key).Select(g => new ReportOrderStatusDto
                {
                    Status = g.Key.ToString(), Orders = g.Sum(o => o.Orders)
                }).ToList(),
                PaymentsWithoutDate = payments.Sum(p => p.WithoutDate),
                PaidOnClosedOrders = paid.Sum(p => p.OnClosedOrders),
                PaidOnClosedOrdersAmount = paid.Sum(p => p.OnClosedOrdersAmount)
            };

            report.Changes = Compare(report.Totals, report.PreviousTotals);
            report.Insights = ReportInsights.For(report, await _repo.GetLowStockSales(range, BusinessLimits.LowStock, LowStockItems));
            return report;
        }

        private static (bool Monthly, DateOnly Start) ReadPeriod(string? period, int? year, int? month, DateOnly today)
        {
            var monthly = period?.Trim().ToLowerInvariant() switch
            {
                "monthly" => true,
                "annual" => false,
                _ => throw new BadRequestException($"Invalid period '{period}'. Use one of: monthly, annual")
            };

            if (year is not int y || y < FirstYear || y > today.Year)
                throw new BadRequestException($"Year must be between {FirstYear} and {today.Year}");
            if (!monthly)
                return (false, new DateOnly(y, 1, 1));

            if (month is not int m || m < 1 || m > 12)
                throw new BadRequestException("Month must be between 1 and 12");

            var start = new DateOnly(y, m, 1);
            if (start > today)
                throw new BadRequestException("This month hasn't started yet");
            return (true, start);
        }

        private static DateOnly Next(DateOnly start, bool monthly) => monthly ? start.AddMonths(1) : start.AddYears(1);

        // The totals are the sum of the rows, so the two always agree
        private static T Fill<T>(T totals, List<Line> lines) where T : ReportTotalsDto
        {
            totals.Orders = lines.Sum(l => l.Orders);
            totals.PaidOrders = lines.Sum(l => l.PaidOrders);
            totals.UnitsSold = lines.Sum(l => l.Units);
            totals.NetSales = lines.Sum(l => l.NetSales);
            totals.Refunds = lines.Sum(l => l.Refunds);
            totals.CancelledOrders = lines.Sum(l => l.Cancelled);
            totals.AverageOrderValue = totals.PaidOrders == 0
                ? null
                : Math.Round(lines.Sum(l => l.PaidOrderValue) / totals.PaidOrders, 2, MidpointRounding.AwayFromZero);
            return totals;
        }

        private static ReportChangesDto Compare(ReportTotalsDto now, ReportTotalsDto before) => new()
        {
            NetSales = Change(now.NetSales, before.NetSales),
            PaidOrders = Change(now.PaidOrders, before.PaidOrders),
            UnitsSold = Change(now.UnitsSold, before.UnitsSold),
            AverageOrderValue = Change(now.AverageOrderValue, before.AverageOrderValue),
            Refunds = Change(now.Refunds, before.Refunds),
            CancelledOrders = Change(now.CancelledOrders, before.CancelledOrders)
        };

        private static decimal? Change(decimal? now, decimal? before) =>
            now == null || before is null or 0 ? null : Math.Round((now.Value - before.Value) / before.Value * 100, 1, MidpointRounding.AwayFromZero);
    }
}
