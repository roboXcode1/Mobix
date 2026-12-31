using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CompanyController : ControllerBase
    {
        private readonly ICompanyService _companyService;

        public CompanyController(ICompanyService companyService)
        {
            _companyService = companyService;
        }


        [HttpGet]
        public async Task<IActionResult> GetCompanies() => Ok(await _companyService.GetCompanies());

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetCompanyById(int id) => Ok(await _companyService.GetCompanyById(id));

        // No attribute: the service allows the very first one without a login
        [HttpPost]
        public async Task<IActionResult> CreateCompany([FromBody] CreateCompanyDto dto)
        {
            var result = await _companyService.CreateCompany(dto, await SessionAccess.GetUser(HttpContext));
            return CreatedAtAction(nameof(GetCompanyById), new { id = result.Id }, result);
        }

        [HttpPatch("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> UpdateCompany(int id, [FromBody] UpdateCompanyDto dto)
        {
            await _companyService.UpdateCompany(id, dto);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> DeleteCompany(int id)
        {
            await _companyService.DeleteCompany(id);
            return NoContent();
        }
    }
}
