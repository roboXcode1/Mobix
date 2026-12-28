using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Tier_X_App.BLL.Services;
using Tier_X_App.DAL.Model;

namespace Mobix.Guard
{
    public static class SessionAccess
    {
        private const string CacheKey = "Mobix.CurrentUser";

        // Reads the user from the database once per request, so removed or demoted staff
        // lose access straight away instead of when their session ends.
        public static async Task<ApplicationUser?> GetUser(HttpContext context)
        {
            if (context.Items.TryGetValue(CacheKey, out var cached))
                return (ApplicationUser?)cached;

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
                if (user.Employee != null)
                {
                    context.Session.SetString("BranchId", user.Employee.BranchId.ToString());
                    context.Session.SetString("Designation", user.Employee.Designation);
                }
            }

            context.Items[CacheKey] = user;
            return user;
        }

        public static bool IsBranchManager(ApplicationUser? user)
        {
            return user?.Role == "Employee"
                && string.Equals(user.Employee?.Designation, "Branch Manager", StringComparison.OrdinalIgnoreCase);
        }

        public static async Task<bool> IsBranchManager(HttpContext context)
        {
            return IsBranchManager(await GetUser(context));
        }
    }

    public class SessionAuthorizer : ActionFilterAttribute
    {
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
        protected virtual string? Check(ApplicationUser user) => null;
    }

    public class RoleAuthorizer : SessionAuthorizer
    {
        private readonly string[] _roles;

        public RoleAuthorizer(params string[] roles)
        {
            _roles = roles;
        }

        protected override string? Check(ApplicationUser user) =>
            _roles.Contains(user.Role) ? null : "Forbidden: insufficient role permissions";
    }

    public class BranchManagerAuthorizer : SessionAuthorizer
    {
        protected override string? Check(ApplicationUser user) =>
            SessionAccess.IsBranchManager(user) ? null : "Forbidden: Branch Manager access required";
    }
}
