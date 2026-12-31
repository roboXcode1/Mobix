namespace Tier_X_App.BLL.DTOs
{
    public class ReportTotalsDto
    {
        // Every order placed, whatever its status
        public int Orders { get; set; }
        public int PaidOrders { get; set; }
        public int UnitsSold { get; set; }
        // Paid payments. Refunds are not part of it.
        public decimal NetSales { get; set; }
        public decimal Refunds { get; set; }
        public int CancelledOrders { get; set; }
        // Null without paid orders
        public decimal? AverageOrderValue { get; set; }
    }

    // One day or month
    public class ReportRowDto : ReportTotalsDto
    {
        public DateOnly Start { get; set; }
        public DateOnly End { get; set; }
    }

    // Percent change from the previous period; null when that period has nothing to compare with
    public class ReportChangesDto
    {
        public decimal? NetSales { get; set; }
        public decimal? PaidOrders { get; set; }
        public decimal? UnitsSold { get; set; }
        public decimal? AverageOrderValue { get; set; }
        public decimal? Refunds { get; set; }
        public decimal? CancelledOrders { get; set; }
    }

    public class ReportDto
    {
        // "monthly" or "annual"
        public string Period { get; set; } = string.Empty;
        public DateOnly Start { get; set; }
        public DateOnly End { get; set; }
        public DateOnly PreviousStart { get; set; }
        // The period has not ended yet
        public bool InProgress { get; set; }

        public ReportTotalsDto Totals { get; set; } = new();
        public ReportTotalsDto PreviousTotals { get; set; } = new();
        public ReportChangesDto Changes { get; set; } = new();

        // Every day or month of the period, also the empty ones
        public List<ReportRowDto> Rows { get; set; } = new();
        public List<decimal> PreviousNetSales { get; set; } = new();

        public List<ReportProductDto> TopProducts { get; set; } = new();
        public List<ReportCategoryDto> Categories { get; set; } = new();
        public List<ReportPaymentMethodDto> PaymentMethods { get; set; } = new();
        public List<ReportOrderStatusDto> OrderStatuses { get; set; } = new();

        // Counted on their order's date instead
        public int PaymentsWithoutDate { get; set; }
        // Part of the net sales until they are refunded
        public int PaidOnClosedOrders { get; set; }
        public decimal PaidOnClosedOrdersAmount { get; set; }

        public List<string> Insights { get; set; } = new();
    }

    public class ReportProductDto
    {
        public int ProductId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Model { get; set; } = string.Empty;
        public decimal Sales { get; set; }
        public int UnitsSold { get; set; }
    }

    public class ReportCategoryDto
    {
        public int CategoryId { get; set; }
        public string Name { get; set; } = string.Empty;
        public decimal Sales { get; set; }
        public int UnitsSold { get; set; }
    }

    public class ReportPaymentMethodDto
    {
        public string Method { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public int Payments { get; set; }
    }

    public class ReportOrderStatusDto
    {
        public string Status { get; set; } = string.Empty;
        public int Orders { get; set; }
    }
}
