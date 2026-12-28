using Tier_X_App.DAL.EF;

namespace Tier_X_App.DAL.Repositories
{
    public class UnitOfWork : IUnitOfWork
    {
        private readonly AppDbContext _context;

        public UnitOfWork(AppDbContext context)
        {
            _context = context;
        }

        public async Task InTransaction(Func<Task> work)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync();
            await work();
            await transaction.CommitAsync();
        }
    }
}
