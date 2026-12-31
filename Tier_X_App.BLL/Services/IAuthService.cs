using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IAuthService
    {
        Task<UserDto> RegisterCustomer(RegisterDto dto);
        Task<UserDto> Login(LoginDto dto);
        Task ChangePassword(string userId, ChangePasswordDto dto);
        Task SetPassword(string userId, SetPasswordDto dto);
        string HashPassword(string password);
        bool VerifyPassword(string password, string? storedHash);
    }
}
