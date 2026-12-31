using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [RoleAuthorizer("Customer")]
    public class CartController : ControllerBase
    {
        private readonly ICartService _cartService;

        public CartController(ICartService cartService)
        {
            _cartService = cartService;
        }


        [HttpGet]
        public async Task<IActionResult> GetMyCart() => Ok(await _cartService.GetCart(HttpContext.CurrentUser().Id));

        [HttpPost("items")]
        public async Task<IActionResult> AddItem([FromBody] AddCartItemDto dto) =>
            Ok(await _cartService.AddItem(HttpContext.CurrentUser().Id, dto));

        [HttpPatch("items/{cartItemId:int}")]
        public async Task<IActionResult> UpdateItemQuantity(int cartItemId, [FromBody] UpdateCartItemDto dto)
        {
            await _cartService.UpdateItemQuantity(HttpContext.CurrentUser().Id, cartItemId, dto);
            return NoContent();
        }

        [HttpDelete("items/{cartItemId:int}")]
        public async Task<IActionResult> RemoveItem(int cartItemId)
        {
            await _cartService.RemoveItem(HttpContext.CurrentUser().Id, cartItemId);
            return NoContent();
        }

        [HttpDelete("clear")]
        public async Task<IActionResult> ClearCart()
        {
            await _cartService.ClearCart(HttpContext.CurrentUser().Id);
            return NoContent();
        }
    }
}
