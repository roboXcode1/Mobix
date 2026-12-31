using Tier_X_App.BLL.Exceptions;

namespace Tier_X_App.BLL.Services
{
    // Days as the showrooms see them. Times are stored in UTC.
    public static class ShopCalendar
    {
        // Bangladesh, which has no daylight saving time
        public static readonly TimeSpan Offset = TimeSpan.FromHours(6);

        public static DateOnly Today(DateTime utcNow) => DateOnly.FromDateTime(utcNow + Offset);

        // The UTC time at which a day begins
        public static DateTime StartOfDay(DateOnly day) => day.ToDateTime(TimeOnly.MinValue) - Offset;

        // The UTC start of a period that ends now and includes today
        public static DateTime StartOf(string? period, DateTime utcNow)
        {
            var days = period?.Trim().ToLowerInvariant() switch
            {
                "today" => 1,
                "7days" => 7,
                "30days" => 30,
                _ => throw new BadRequestException($"Invalid period '{period}'. Use one of: today, 7days, 30days")
            };

            return (utcNow + Offset).Date.AddDays(1 - days) - Offset;
        }
    }
}
