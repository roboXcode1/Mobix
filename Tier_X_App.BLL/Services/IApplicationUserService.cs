using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IApplicationUserService
    {
        Task<UserDto> GetUserById(string id);
        Task UpdateProfile(string userId, UpdateProfileDto dto);

        // The user as stored right now, or null if they no longer have access
        Task<UserDto?> GetActiveUser(string userId);
    }
}
