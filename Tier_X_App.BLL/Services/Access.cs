using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.BLL.Services
{
    public static class Access
    {
        public const string BranchManager = "Branch Manager";

        public static bool IsBranchManager(UserDto? user)
        {
            return user?.Role == nameof(UserRole.Employee)
                && string.Equals(user.Designation, BranchManager, StringComparison.OrdinalIgnoreCase);
        }

        // 401 when nobody is signed in, 403 when they are not a Branch Manager
        internal static void RequireBranchManager(UserDto? user)
        {
            if (user == null)
                throw new UnauthorizedException("Unauthorized");
            if (!IsBranchManager(user))
                throw new ForbiddenException("Forbidden: Branch Manager access required");
        }

        // Every other designation is a Sales Employee
        public static bool IsSalesEmployee(UserDto user) =>
            user.Role == nameof(UserRole.Employee) && !IsBranchManager(user);

        // Customers see only their own orders, employees only their branch's
        internal static bool CanSee(UserDto user, Order order) =>
            user.Role == nameof(UserRole.Customer) ? order.CustomerId == user.Id : order.BranchId == user.BranchId;
    }
}
