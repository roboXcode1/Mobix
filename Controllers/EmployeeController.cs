using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class EmployeeController : ControllerBase
    {
        private readonly IEmployeeService _employeeService;

        public EmployeeController(IEmployeeService employeeService)
        {
            _employeeService = employeeService;
        }


        // One-time bootstrap endpoint to create the very first Branch Manager when no employees exist yet
        [HttpPost("bootstrap-manager")]
        public async Task<IActionResult> BootstrapBranchManager([FromBody] BootstrapManagerDto dto)
        {
            var employee = await _employeeService.BootstrapManager(dto);
            return StatusCode(201, new { message = "Initial Branch Manager created", employee });
        }

        [HttpGet("me")]
        [RoleAuthorizer("Employee")]
        public async Task<IActionResult> GetMyEmployeeProfile() =>
            Ok(await _employeeService.GetEmployeeByUserId(HttpContext.CurrentUser().Id));

        [HttpGet]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> GetMyBranchEmployees() =>
            Ok(await _employeeService.GetEmployeesByBranchId(HttpContext.CurrentBranchId()));

        [HttpGet("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> GetEmployeeById(int id) =>
            Ok(await _employeeService.GetEmployee(id, HttpContext.CurrentBranchId()));

        [HttpPost]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> CreateEmployee([FromBody] CreateEmployeeDto dto)
        {
            var result = await _employeeService.CreateEmployee(dto, HttpContext.CurrentBranchId());
            return CreatedAtAction(nameof(GetEmployeeById), new { id = result.Id }, result);
        }

        [HttpPatch("{id:int}/designation")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> UpdateDesignation(int id, [FromBody] UpdateDesignationDto dto)
        {
            await _employeeService.UpdateDesignation(id, HttpContext.CurrentBranchId(), dto);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [BranchManagerAuthorizer]
        public async Task<IActionResult> DeleteEmployee(int id)
        {
            await _employeeService.DeleteEmployee(id, HttpContext.CurrentBranchId());
            return NoContent();
        }
    }
}
