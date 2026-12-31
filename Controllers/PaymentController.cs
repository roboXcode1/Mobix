using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [SessionAuthorizer]
    public class PaymentController : ControllerBase
    {
        private readonly IPaymentService _paymentService;

        public PaymentController(IPaymentService paymentService)
        {
            _paymentService = paymentService;
        }


        // Customers pay their own orders; Branch Managers record payments for their branch's orders
        [HttpPost]
        public async Task<IActionResult> CreatePayment([FromBody] CreatePaymentDto dto)
        {
            var result = await _paymentService.CreatePayment(dto, HttpContext.CurrentUser());
            return CreatedAtAction(nameof(GetPaymentsByOrderId), new { orderId = result.OrderId }, result);
        }

        [HttpGet("my-payments")]
        [RoleAuthorizer("Customer")]
        public async Task<IActionResult> GetMyPayments() =>
            Ok(await _paymentService.GetPaymentsByCustomerId(HttpContext.CurrentUser().Id));

        [HttpGet("branch-payments")]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> GetBranchPayments() =>
            Ok(await _paymentService.GetPaymentsByBranchId(HttpContext.CurrentBranchId()));

        [HttpGet("order/{orderId:int}")]
        public async Task<IActionResult> GetPaymentsByOrderId(int orderId) =>
            Ok(await _paymentService.GetPaymentsForOrder(orderId, HttpContext.CurrentUser()));

        [HttpPatch("{id:int}/status")]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> UpdatePaymentStatus(int id, [FromBody] UpdatePaymentStatusDto dto)
        {
            await _paymentService.UpdatePaymentStatus(id, dto, HttpContext.CurrentUser());
            return NoContent();
        }
    }
}
