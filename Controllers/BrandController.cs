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
    public class BrandController : ControllerBase
    {
        private readonly IBrandService _brandService;

        public BrandController(IBrandService brandService)
        {
            _brandService = brandService;
        }


        [HttpGet]
        public async Task<IActionResult> GetBrands() => Ok(await _brandService.GetBrands());

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetBrandById(int id) => Ok(await _brandService.GetBrandById(id));

        [HttpGet("search")]
        public async Task<IActionResult> SearchBrands([FromQuery, MaxLength(BusinessLimits.MaxKeyword, ErrorMessage = "Search text is too long")] string? keyword) =>
            Ok(await _brandService.SearchBrands(keyword ?? string.Empty));

        [HttpPost]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> CreateBrand([FromBody] CreateBrandDto dto)
        {
            var result = await _brandService.CreateBrand(dto);
            return CreatedAtAction(nameof(GetBrandById), new { id = result.Id }, result);
        }

        [HttpPatch("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> UpdateBrand(int id, [FromBody] UpdateBrandDto dto)
        {
            await _brandService.UpdateBrand(id, dto);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> DeleteBrand(int id)
        {
            await _brandService.DeleteBrand(id);
            return NoContent();
        }
    }
}
