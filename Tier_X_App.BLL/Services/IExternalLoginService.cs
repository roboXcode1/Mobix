using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IExternalLoginService
    {
        // The linked user, or a new customer. Never links to an existing account by email.
        Task<UserDto> SignIn(ExternalIdentityDto identity);

        // Adds the provider account to a user who is already signed in
        Task Link(string userId, ExternalIdentityDto identity);

        // configured: the providers this server has keys for
        Task Unlink(string userId, string provider, IReadOnlyCollection<string> configured);
        Task<SignInMethodsDto> GetSignInMethods(string userId, IReadOnlyCollection<string> configured);
    }
}
