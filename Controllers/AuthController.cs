using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly IApplicationUserService _userService;

        public AuthController(IAuthService authService, IApplicationUserService userService)
        {
            _authService = authService;
            _userService = userService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDto dto)
        {
            var user = await _authService.RegisterCustomer(dto);
            return StatusCode(201, new { message = "Registration successful", user });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            var user = await _authService.Login(dto);

            HttpContext.Session.Clear();
            HttpContext.Session.SetString("UserId", user.Id);
            HttpContext.Session.SetString("Email", user.Email);
            HttpContext.Session.SetString("Role", user.Role);

            if (user.EmployeeId != null)
            {
                HttpContext.Session.SetString("EmployeeId", user.EmployeeId.Value.ToString());
                HttpContext.Session.SetString("BranchId", user.BranchId!.Value.ToString());
                HttpContext.Session.SetString("Designation", user.Designation!);
            }

            return Ok(new { message = "Login successful", user });
        }

        [HttpPost("logout")]
        [SessionAuthorizer]
        public IActionResult Logout()
        {
            HttpContext.Session.Clear();
            return NoContent();
        }

        [HttpGet("me")]
        [SessionAuthorizer]
        public async Task<IActionResult> GetProfile() =>
            Ok(await _userService.GetUserById(HttpContext.CurrentUser().Id));

        [HttpPatch("profile")]
        [SessionAuthorizer]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto dto)
        {
            await _userService.UpdateProfile(HttpContext.CurrentUser().Id, dto);
            return NoContent();
        }

        [HttpPatch("change-password")]
        [SessionAuthorizer]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto dto)
        {
            await _authService.ChangePassword(HttpContext.CurrentUser().Id, dto);
            return NoContent();
        }
    }
}
