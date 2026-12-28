using Tier_X_App.DAL.Model;

namespace Tier_X_App.BLL.Services
{
    public interface IApplicationUserService
    {
        Task<IEnumerable<ApplicationUser>> GetUsers();
        Task<ApplicationUser?> GetUserById(string id);
        Task<ApplicationUser?> GetUserByEmail(string email);
        Task UpdateProfile(string userId, string name, string? phone);

        // The user as stored right now, or null if they no longer have access
        Task<ApplicationUser?> GetActiveUser(string userId);
    }
}
