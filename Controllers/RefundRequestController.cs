using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [RoleAuthorizer("Employee")]
    public class RefundRequestController : ControllerBase
    {
        private readonly IRefundRequestService _refundRequestService;

        public RefundRequestController(IRefundRequestService refundRequestService)
        {
            _refundRequestService = refundRequestService;
        }


        // Requests for the employee's branch, newest first
        [HttpGet]
        public async Task<IActionResult> GetBranchRequests([FromQuery] string? status = null) =>
            Ok(await _refundRequestService.GetRequestsByBranchId(HttpContext.CurrentBranchId(), status));

        [HttpPost]
        public async Task<IActionResult> CreateRequest([FromBody] CreateRefundRequestDto dto) =>
            StatusCode(201, await _refundRequestService.CreateRequest(dto, HttpContext.CurrentUser()));

        [HttpPatch("{id:int}/approve")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> Approve(int id, [FromBody] ReviewRefundRequestDto dto) =>
            Ok(await _refundRequestService.Approve(id, dto, HttpContext.CurrentUser()));

        [HttpPatch("{id:int}/reject")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> Reject(int id, [FromBody] ReviewRefundRequestDto dto) =>
            Ok(await _refundRequestService.Reject(id, dto, HttpContext.CurrentUser()));
    }
}
