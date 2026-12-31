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
    public class CategoryController : ControllerBase
    {
        private readonly ICategoryService _categoryService;

        public CategoryController(ICategoryService categoryService)
        {
            _categoryService = categoryService;
        }


        [HttpGet]
        public async Task<IActionResult> GetCategories() => Ok(await _categoryService.GetCategories());

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetCategoryById(int id) => Ok(await _categoryService.GetCategoryById(id));

        [HttpGet("search")]
        public async Task<IActionResult> SearchCategories([FromQuery, MaxLength(BusinessLimits.MaxKeyword, ErrorMessage = "Search text is too long")] string? keyword) =>
            Ok(await _categoryService.SearchCategories(keyword ?? string.Empty));

        [HttpPost]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> CreateCategory([FromBody] CreateCategoryDto dto)
        {
            var result = await _categoryService.CreateCategory(dto);
            return CreatedAtAction(nameof(GetCategoryById), new { id = result.Id }, result);
        }

        [HttpPatch("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> UpdateCategory(int id, [FromBody] UpdateCategoryDto dto)
        {
            await _categoryService.UpdateCategory(id, dto);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> DeleteCategory(int id)
        {
            await _categoryService.DeleteCategory(id);
            return NoContent();
        }
    }
}
