using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IReportService
    {
        // The period is "monthly", which needs a month, or "annual"
        Task<ReportDto> GetReport(int branchId, string? period, int? year, int? month);
    }
}
