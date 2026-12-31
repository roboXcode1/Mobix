using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [SessionAuthorizer]
    public class OrderController : ControllerBase
    {
        private readonly IOrderService _orderService;

        public OrderController(IOrderService orderService)
        {
            _orderService = orderService;
        }


        // Online order from the cart
        [HttpPost("checkout")]
        [RoleAuthorizer("Customer")]
        public async Task<IActionResult> Checkout([FromBody] CheckoutDto dto)
        {
            var result = await _orderService.Checkout(HttpContext.CurrentUser().Id, dto);
            return CreatedAtAction(nameof(GetOrderById), new { id = result.Id }, result);
        }

        [HttpPost("in-store")]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> CreateInStoreSale([FromBody] CreateInStoreSaleDto dto)
        {
            var result = await _orderService.CreateInStoreSale(HttpContext.CurrentUser(), dto);
            return CreatedAtAction(nameof(GetOrderById), new { id = result.Id }, result);
        }

        [HttpGet("my-orders")]
        [RoleAuthorizer("Customer")]
        public async Task<IActionResult> GetMyOrders() =>
            Ok(await _orderService.GetOrdersByCustomerId(HttpContext.CurrentUser().Id));

        [HttpGet("branch-orders")]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> GetBranchOrders() =>
            Ok(await _orderService.GetOrdersByBranchId(HttpContext.CurrentBranchId()));

        // In-store sales of the signed-in employee. Period: today, 7days or 30days
        [HttpGet("my-sales")]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> GetMySales([FromQuery] string period = "today") =>
            Ok(await _orderService.GetMySales(HttpContext.CurrentUser(), period));

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetOrderById(int id) =>
            Ok(await _orderService.GetOrder(id, HttpContext.CurrentUser()));

        [HttpPatch("{id:int}/status")]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> UpdateOrderStatus(int id, [FromBody] UpdateOrderStatusDto dto)
        {
            await _orderService.UpdateOrderStatus(id, dto, HttpContext.CurrentUser());
            return NoContent();
        }

        [HttpPatch("{id:int}/cancel")]
        [RoleAuthorizer("Customer")]
        public async Task<IActionResult> CancelOrder(int id)
        {
            await _orderService.CancelCustomerOrder(id, HttpContext.CurrentUser().Id);
            return NoContent();
        }
    }
}
