using Microsoft.EntityFrameworkCore;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public class ExternalLoginRepository : IExternalLoginRepository
    {
        private readonly AppDbContext _context;

        public ExternalLoginRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<ExternalLogin?> GetLogin(string provider, string providerUserId)
        {
            return await _context.ExternalLogins
                .Include(l => l.User)
                .ThenInclude(u => u!.Employee)
                .FirstOrDefaultAsync(l => l.Provider == provider && l.ProviderUserId == providerUserId);
        }

        public async Task<List<ExternalLogin>> GetLoginsByUserId(string userId)
        {
            return await _context.ExternalLogins.Where(l => l.UserId == userId).ToListAsync();
        }

        public async Task CreateLogin(ExternalLogin login)
        {
            await _context.ExternalLogins.AddAsync(login);
            await _context.SaveChangesAsync();
        }

        public async Task DeleteLogin(ExternalLogin login)
        {
            _context.ExternalLogins.Remove(login);
            await _context.SaveChangesAsync();
        }
    }
}
