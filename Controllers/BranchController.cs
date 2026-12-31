using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class BranchController : ControllerBase
    {
        private readonly IBranchService _branchService;

        public BranchController(IBranchService branchService)
        {
            _branchService = branchService;
        }


        [HttpGet]
        public async Task<IActionResult> GetBranches() => Ok(await _branchService.GetBranches());

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetBranchById(int id) => Ok(await _branchService.GetBranchById(id));

        [HttpGet("company/{companyId:int}")]
        public async Task<IActionResult> GetBranchesByCompanyId(int companyId) =>
            Ok(await _branchService.GetBranchesByCompanyId(companyId));

        // No attribute: the service allows the very first one without a login
        [HttpPost]
        public async Task<IActionResult> CreateBranch([FromBody] CreateBranchDto dto)
        {
            var result = await _branchService.CreateBranch(dto, await SessionAccess.GetUser(HttpContext));
            return CreatedAtAction(nameof(GetBranchById), new { id = result.Id }, result);
        }

        [HttpPatch("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> UpdateBranch(int id, [FromBody] UpdateBranchDto dto)
        {
            await _branchService.UpdateBranch(id, dto);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> DeleteBranch(int id)
        {
            await _branchService.DeleteBranch(id);
            return NoContent();
        }
    }
}
