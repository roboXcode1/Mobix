using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProductVariantController : ControllerBase
    {
        private readonly IProductVariantService _variantService;

        public ProductVariantController(IProductVariantService variantService)
        {
            _variantService = variantService;
        }


        [HttpGet]
        public async Task<IActionResult> GetVariants([FromQuery] int? productId) =>
            Ok(await _variantService.GetVariants(productId, await HttpContext.IsEmployee()));

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetVariantById(int id) => Ok(await _variantService.GetVariantById(id, await HttpContext.IsEmployee()));

        [HttpPost]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> CreateVariant([FromBody] CreateProductVariantDto dto)
        {
            var result = await _variantService.CreateVariant(dto);
            return CreatedAtAction(nameof(GetVariantById), new { id = result.Id }, result);
        }

        [HttpPatch("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> UpdateVariant(int id, [FromBody] UpdateProductVariantDto dto)
        {
            await _variantService.UpdateVariant(id, dto);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> DeleteVariant(int id)
        {
            await _variantService.DeleteVariant(id);
            return NoContent();
        }
    }
}
