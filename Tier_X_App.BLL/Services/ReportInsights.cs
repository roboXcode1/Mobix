using System.Globalization;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    // Short sentences about a report, from fixed rules. A rule without enough data says nothing.
    internal static class ReportInsights
    {
        private const int Most = 5;

        public static List<string> For(ReportDto report, List<LowStockSale> lowStock)
        {
            var sentences = new List<string?> { Change(report), BestRow(report), TopProduct(report) };
            sentences.AddRange(lowStock.Select(LowStock));
            sentences.Add(Refunds(report));
            sentences.Add(TopMethod(report));
            return sentences.OfType<string>().Take(Most).ToList();
        }

        private static string? Change(ReportDto report)
        {
            if (report.Changes.NetSales is not decimal change)
                return null;

            var before = $"{Name(report.PreviousStart, report.Period == "annual")} ({Money(report.PreviousTotals.NetSales)})";
            var soFar = report.InProgress ? " so far" : "";
            return change == 0
                ? $"Net sales{soFar} are level with {before}."
                : $"Net sales{soFar} are {Percent(Math.Abs(change))} {(change > 0 ? "higher" : "lower")} than in {before}.";
        }

        // Needs sales on two days or months, and one clear best
        private static string? BestRow(ReportDto report)
        {
            var best = report.Rows.Where(r => r.NetSales > 0).OrderByDescending(r => r.NetSales).Take(2).ToList();
            if (best.Count < 2 || best[0].NetSales == best[1].NetSales)
                return null;

            var annual = report.Period == "annual";
            var name = best[0].Start.ToString(annual ? "MMMM" : "MMMM d", CultureInfo.InvariantCulture);
            return $"The best {(annual ? "month" : "day")} was {name}, with {Money(best[0].NetSales)} in net sales.";
        }

        private static string? TopProduct(ReportDto report)
        {
            var top = report.TopProducts.FirstOrDefault();
            return top == null ? null : $"The top product was {top.Name}: {Units(top.UnitsSold)} sold for {Money(top.Sales)}.";
        }

        private static string LowStock(LowStockSale item)
        {
            var version = string.Join(", ", new[] { item.Color, item.RAM == null ? null : $"{item.RAM} RAM", item.Storage }.Where(v => !string.IsNullOrEmpty(v)));
            var left = item.Left == 0 ? "is now out of stock" : $"now has only {item.Left} left";
            return $"{item.Name} ({version}) sold {Units(item.Units)} and {left}.";
        }

        private static string? Refunds(ReportDto report)
        {
            var refunds = report.Totals.Refunds;
            return refunds == 0
                ? null
                : $"{Money(refunds)} was refunded, {Percent(Math.Round(refunds / (refunds + report.Totals.NetSales) * 100, 1, MidpointRounding.AwayFromZero))} of the money taken.";
        }

        // Only worth saying when there was a choice of methods
        private static string? TopMethod(ReportDto report)
        {
            if (report.PaymentMethods.Count < 2 || report.Totals.NetSales == 0)
                return null;

            var top = report.PaymentMethods[0];
            var name = top.Method switch { "MobileBanking" => "Mobile banking", "BankTransfer" => "Bank transfer", _ => top.Method };
            return $"{name} brought in {Percent(Math.Round(top.Amount / report.Totals.NetSales * 100, 1, MidpointRounding.AwayFromZero))} of net sales.";
        }

        private static string Name(DateOnly start, bool annual) => start.ToString(annual ? "yyyy" : "MMMM yyyy", CultureInfo.InvariantCulture);

        private static string Money(decimal amount) =>
            "\u09F3" + amount.ToString(amount == decimal.Truncate(amount) ? "N0" : "N2", CultureInfo.InvariantCulture);

        private static string Percent(decimal value) => value.ToString("#,0.#", CultureInfo.InvariantCulture) + "%";

        private static string Units(int count) => $"{count.ToString("N0", CultureInfo.InvariantCulture)} {(count == 1 ? "unit" : "units")}";
    }
}
