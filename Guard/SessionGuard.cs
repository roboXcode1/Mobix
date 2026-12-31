using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Services;

namespace Mobix.Guard
{
    public static class SessionAccess
    {
        private const string CacheKey = "Mobix.CurrentUser";

        // Reads the user from the database once per request, so removed or demoted staff
        // lose access straight away instead of when their session ends.
        public static async Task<UserDto?> GetUser(HttpContext context)
        {
            if (context.Items.TryGetValue(CacheKey, out var cached))
                return (UserDto?)cached;

            var userId = context.Session.GetString("UserId");
            if (string.IsNullOrEmpty(userId))
                return null;

            var users = context.RequestServices.GetRequiredService<IApplicationUserService>();
            var user = await users.GetActiveUser(userId);

            if (user == null)
            {
                context.Session.Clear();
            }
            else
            {
                context.Session.SetString("Role", user.Role);
                if (user.BranchId != null)
                {
                    context.Session.SetString("BranchId", user.BranchId.Value.ToString());
                    context.Session.SetString("Designation", user.Designation!);
                }
            }

            context.Items[CacheKey] = user;
            return user;
        }

        // For public actions that show staff more, such as inactive products
        public static async Task<bool> IsEmployee(this HttpContext context) => (await GetUser(context))?.Role == "Employee";

        // The signed-in user, on actions guarded by one of the authorizers below
        public static UserDto CurrentUser(this HttpContext context) => (UserDto)context.Items[CacheKey]!;

        // The signed-in employee's branch
        public static int CurrentBranchId(this HttpContext context) => context.CurrentUser().BranchId!.Value;
    }

    public class SessionAuthorizer : ActionFilterAttribute
    {
        public SessionAuthorizer()
        {
            // Before the automatic check of the request body (-2000), so a refused user gets 401 or 403, not 400
            Order = -3000;
        }

        public override async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            var user = await SessionAccess.GetUser(context.HttpContext);
            if (user == null)
            {
                context.Result = new JsonResult(new { message = "Unauthorized" }) { StatusCode = 401 };
                return;
            }

            var refusal = Check(user);
            if (refusal != null)
            {
                context.Result = new JsonResult(new { message = refusal }) { StatusCode = 403 };
                return;
            }

            await next();
        }

        // Returns why the user is refused, or null when allowed
        protected virtual string? Check(UserDto user) => null;
    }

    public class RoleAuthorizer : SessionAuthorizer
    {
        private readonly string[] _roles;

        public RoleAuthorizer(params string[] roles)
        {
            _roles = roles;
        }

        protected override string? Check(UserDto user) =>
            _roles.Contains(user.Role) ? null : "Forbidden: insufficient role permissions";
    }

    public class BranchManagerAuthorizer : SessionAuthorizer
    {
        protected override string? Check(UserDto user) =>
            Access.IsBranchManager(user) ? null : "Forbidden: Branch Manager access required";
    }
}
