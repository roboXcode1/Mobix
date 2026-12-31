using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProductController : ControllerBase
    {
        private readonly IProductService _productService;
        private readonly IProductImageService _imageService;

        public ProductController(IProductService productService, IProductImageService imageService)
        {
            _productService = productService;
            _imageService = imageService;
        }


        // Only employees can ask for inactive products; everyone else gets the shop's list
        [HttpGet]
        public async Task<IActionResult> GetProducts([FromQuery] bool includeInactive = false) =>
            Ok(await _productService.GetProducts(includeInactive && await HttpContext.IsEmployee()));

        // With variants, prices and the stock of each variant per branch
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetProductById(int id) => Ok(await _productService.GetProductById(id, await HttpContext.IsEmployee()));

        [HttpGet("search")]
        public async Task<IActionResult> SearchProducts(
            [FromQuery, MaxLength(BusinessLimits.MaxKeyword, ErrorMessage = "Search text is too long")] string? keyword,
            [FromQuery] int? brandId,
            [FromQuery] int? categoryId) =>
            Ok(await _productService.SearchProducts(keyword, brandId, categoryId));

        [HttpPost]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> CreateProduct([FromBody] CreateProductDto dto)
        {
            var result = await _productService.CreateProduct(dto);
            return CreatedAtAction(nameof(GetProductById), new { id = result.Id }, result);
        }

        [HttpPatch("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> UpdateProduct(int id, [FromBody] UpdateProductDto dto)
        {
            await _productService.UpdateProduct(id, dto);
            return NoContent();
        }

        // Takes a product out of the shop, or puts it back, without touching its history
        [HttpPatch("{id:int}/active")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> SetActive(int id, [FromBody] UpdateProductActiveDto dto)
        {
            await _productService.SetActive(id, dto.IsActive!.Value);
            return NoContent();
        }

        // Stores a picture and returns the address to save as the product's ImageUrl
        [HttpPost("image")]
        [BranchManagerAuthorizer]
        [RequestSizeLimit(BusinessLimits.MaxImageBytes + 1024 * 1024)]
        public async Task<IActionResult> UploadImage(IFormFile file)
        {
            await using var content = file.OpenReadStream();
            return StatusCode(201, new { imageUrl = await _imageService.Upload(content, file.Length) });
        }

        [HttpDelete("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> DeleteProduct(int id)
        {
            await _productService.DeleteProduct(id);
            return NoContent();
        }
    }
}
