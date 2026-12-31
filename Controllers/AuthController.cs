using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Mvc;
using Mobix.Guard;
using Tier_X_App.BLL;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.BLL.Services;

namespace Mobix.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly IApplicationUserService _userService;
        private readonly IExternalLoginService _externalLogins;

        public AuthController(IAuthService authService, IApplicationUserService userService, IExternalLoginService externalLogins)
        {
            _authService = authService;
            _userService = userService;
            _externalLogins = externalLogins;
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
            StartSession(user);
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

        [HttpPost("set-password")]
        [SessionAuthorizer]
        public async Task<IActionResult> SetPassword([FromBody] SetPasswordDto dto)
        {
            await _authService.SetPassword(HttpContext.CurrentUser().Id, dto);
            return NoContent();
        }

        // The browser opens this address itself: it answers with redirects, not JSON
        [HttpGet("external/{provider}")]
        public async Task<IActionResult> StartExternalLogin(string provider, [FromQuery] string? next, [FromQuery] bool link)
        {
            provider = provider.ToLowerInvariant();
            if (!ExternalProviders.All.Contains(provider))
                throw new NotFoundException("Unknown login provider");

            string? linkUserId = null;
            if (link)
            {
                linkUserId = (await SessionAccess.GetUser(HttpContext))?.Id;
                // Another site must not be able to start linking for a signed-in visitor
                if (linkUserId == null || Request.Headers["Sec-Fetch-Site"] == "cross-site")
                    return Redirect(SocialLogin.FrontendUrl(HttpContext, "/login", ("error", ExternalLoginException.LoginRequired), ("next", "/account")));
            }

            var attempt = SocialLogin.NewAttempt(provider, SocialLogin.SafePath(next), linkUserId);
            if (!(await HttpContext.ConfiguredProviders()).Contains(provider))
                return Redirect(SocialLogin.ErrorUrl(HttpContext, attempt, ExternalLoginException.NotConfigured));

            return Challenge(attempt, provider);
        }

        // Runs after /signin-google or /signin-github has checked the provider's answer
        [HttpGet("external/complete")]
        public async Task<IActionResult> CompleteExternalLogin()
        {
            var result = await HttpContext.AuthenticateAsync(SocialLogin.ExternalCookie);
            // Used once, whatever the outcome
            await HttpContext.SignOutAsync(SocialLogin.ExternalCookie);

            var attempt = result.Properties;
            var provider = SocialLogin.Provider(attempt);
            var identity = result.Succeeded && provider != null ? SocialLogin.Identity(provider, result.Principal) : null;
            if (string.IsNullOrEmpty(identity?.ProviderUserId))
                return Redirect(SocialLogin.ErrorUrl(HttpContext, attempt, ExternalLoginException.Failed));

            try
            {
                var linkUserId = SocialLogin.LinkUser(attempt);
                if (linkUserId != null)
                {
                    // Must still be the session that asked
                    if ((await SessionAccess.GetUser(HttpContext))?.Id != linkUserId)
                        return Redirect(SocialLogin.FrontendUrl(HttpContext, "/login", ("error", ExternalLoginException.LoginRequired), ("next", "/account")));

                    await _externalLogins.Link(linkUserId, identity);
                    return Redirect(SocialLogin.FrontendUrl(HttpContext, "/account", ("linked", provider)));
                }

                var user = await _externalLogins.SignIn(identity);
                StartSession(user);
                return Redirect(SocialLogin.FrontendUrl(HttpContext, SocialLogin.Next(attempt) ?? (user.EmployeeId != null ? "/staff" : "/")));
            }
            catch (ExternalLoginException refusal)
            {
                return Redirect(SocialLogin.ErrorUrl(HttpContext, attempt, refusal.Code));
            }
            // Two logins at the same moment tried to save the same account
            catch (Exception ex) when (ErrorMapper.Describe(ex) != null)
            {
                return Redirect(SocialLogin.ErrorUrl(HttpContext, attempt, ExternalLoginException.Failed));
            }
        }

        [HttpGet("external-logins")]
        [SessionAuthorizer]
        public async Task<IActionResult> GetSignInMethods() =>
            Ok(await _externalLogins.GetSignInMethods(HttpContext.CurrentUser().Id, await HttpContext.ConfiguredProviders()));

        [HttpDelete("external-logins/{provider}")]
        [SessionAuthorizer]
        public async Task<IActionResult> UnlinkExternalLogin(string provider)
        {
            await _externalLogins.Unlink(HttpContext.CurrentUser().Id, provider.ToLowerInvariant(), await HttpContext.ConfiguredProviders());
            return NoContent();
        }

        // The same session for every kind of login
        private void StartSession(UserDto user)
        {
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
        }
    }
}
