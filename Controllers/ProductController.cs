using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProductController : ControllerBase
    {
        private readonly IProductService _productService;

        public ProductController(IProductService productService)
        {
            _productService = productService;
        }


        [HttpGet]
        public async Task<IActionResult> GetProducts() => Ok(await _productService.GetProducts());

        // With variants, prices and the stock of each variant per branch
        [HttpGet("{id}")]
        public async Task<IActionResult> GetProductById(int id) => Ok(await _productService.GetProductById(id));

        [HttpGet("search")]
        public async Task<IActionResult> SearchProducts(
            [FromQuery] string? keyword,
            [FromQuery] int? brandId,
            [FromQuery] int? categoryId) =>
            Ok(await _productService.SearchProducts(keyword, brandId, categoryId));

        [HttpPost]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> CreateProduct([FromBody] CreateProductDto dto)
        {
            var result = await _productService.CreateProduct(dto);
            return CreatedAtAction(nameof(GetProductById), new { id = result.Id }, result);
        }

        [HttpPatch("{id}")]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> UpdateProduct(int id, [FromBody] UpdateProductDto dto)
        {
            await _productService.UpdateProduct(id, dto);
            return NoContent();
        }

        [HttpDelete("{id}")]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> DeleteProduct(int id)
        {
            await _productService.DeleteProduct(id);
            return NoContent();
        }
    }
}
