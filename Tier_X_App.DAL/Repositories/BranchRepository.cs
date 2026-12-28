using Microsoft.EntityFrameworkCore;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public class BranchRepository : IBranchRepository
    {
        private readonly AppDbContext _context;

        public BranchRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Branch>> GetBranches()
        {
            return await _context.Branches.Include(b => b.Company).ToListAsync();
        }

        public async Task<Branch?> GetBranchById(int id)
        {
            return await _context.Branches.Include(b => b.Company).FirstOrDefaultAsync(b => b.Id == id);
        }

        public async Task<IEnumerable<Branch>> GetBranchesByCompanyId(int companyId)
        {
            return await _context.Branches.Include(b => b.Company).Where(b => b.CompanyId == companyId).ToListAsync();
        }

        public async Task CreateBranch(Branch branch)
        {
            await _context.Branches.AddAsync(branch);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateBranch(Branch branch)
        {
            // Already tracked: saves only the changed columns
            await _context.SaveChangesAsync();
        }

        public async Task DeleteBranch(Branch branch)
        {
            _context.Branches.Remove(branch);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> IsInUse(int branchId)
        {
            return await _context.Employees.AnyAsync(e => e.BranchId == branchId)
                || await _context.Stocks.AnyAsync(s => s.BranchId == branchId)
                || await _context.Orders.AnyAsync(o => o.BranchId == branchId);
        }
    }
}
