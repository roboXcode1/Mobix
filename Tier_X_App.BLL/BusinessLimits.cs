namespace Tier_X_App.BLL
{
    // Upper limits that keep quantities and totals inside what int and decimal(18,2) can hold
    public static class BusinessLimits
    {
        public const int MaxCartQuantity = 1_000;
        public const int MaxStockQuantity = 1_000_000;
        public const int MaxImageBytes = 5 * 1024 * 1024;
        public const decimal MaxPrice = 100_000_000m;
    }
}
