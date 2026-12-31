using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [BranchManagerAuthorizer]
    public class ReportController : ControllerBase
    {
        private readonly IReportService _reportService;

        public ReportController(IReportService reportService)
        {
            _reportService = reportService;
        }


        // Always the signed-in manager's own branch
        [HttpGet]
        public async Task<IActionResult> GetReport([FromQuery] string? period, [FromQuery] int? year, [FromQuery] int? month) =>
            Ok(await _reportService.GetReport(HttpContext.CurrentBranchId(), period, year, month));
    }
}
