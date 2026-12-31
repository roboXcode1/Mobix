using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public interface IExternalLoginRepository
    {
        // Includes the user, with their employee record
        Task<ExternalLogin?> GetLogin(string provider, string providerUserId);
        Task<List<ExternalLogin>> GetLoginsByUserId(string userId);
        Task CreateLogin(ExternalLogin login);
        Task DeleteLogin(ExternalLogin login);
    }
}
