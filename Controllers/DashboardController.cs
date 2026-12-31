using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [SessionAuthorizer]
    public class DashboardController : ControllerBase
    {
        private readonly IDashboardService _dashboardService;

        public DashboardController(IDashboardService dashboardService)
        {
            _dashboardService = dashboardService;
        }


        [HttpGet("customer")]
        [RoleAuthorizer("Customer")]
        public async Task<IActionResult> GetCustomerDashboard() =>
            Ok(await _dashboardService.GetCustomerDashboard(HttpContext.CurrentUser().Id));

        // Includes the branch's total sales
        [HttpGet("employee")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> GetEmployeeDashboard() =>
            Ok(await _dashboardService.GetEmployeeDashboard(HttpContext.CurrentBranchId()));

        [HttpGet("sales")]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> GetSalesDashboard() =>
            Ok(await _dashboardService.GetSalesDashboard(HttpContext.CurrentUser()));

        [HttpGet("branch-manager")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> GetBranchManagerDashboard() =>
            Ok(await _dashboardService.GetBranchManagerDashboard(HttpContext.CurrentBranchId()));
    }
}
