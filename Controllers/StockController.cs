using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class StockController : ControllerBase
    {
        private readonly IStockService _stockService;

        public StockController(IStockService stockService)
        {
            _stockService = stockService;
        }


        // Employee views stock for their assigned branch
        [HttpGet]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> GetMyBranchStock() =>
            Ok(await _stockService.GetStocksByBranchId(HttpContext.CurrentBranchId()));

        // Employee / Branch Manager views low-stock variants in their assigned branch
        [HttpGet("low-stock")]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> GetLowStock([FromQuery] int threshold = 5) =>
            Ok(await _stockService.GetLowStocksByBranchId(HttpContext.CurrentBranchId(), threshold));

        // Customers and employees can view product availability across branches
        [HttpGet("product/{productId:int}")]
        public async Task<IActionResult> GetStockByProduct(int productId) =>
            Ok(await _stockService.GetStocksByProductId(productId, await HttpContext.IsEmployee()));

        // Branch Manager adds or creates stock for their assigned branch
        [HttpPost]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> AddStock([FromBody] AddStockDto dto) =>
            Ok(await _stockService.AddOrCreateStock(HttpContext.CurrentBranchId(), dto));

        // Branch Manager sets the quantity for their assigned branch
        [HttpPatch("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> UpdateStockQuantity(int id, [FromBody] UpdateStockQuantityDto dto)
        {
            await _stockService.UpdateStockQuantity(id, HttpContext.CurrentBranchId(), dto);
            return NoContent();
        }
    }
}
