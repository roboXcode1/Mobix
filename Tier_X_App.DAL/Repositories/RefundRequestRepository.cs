using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public class RefundRequestRepository : IRefundRequestRepository
    {
        private readonly AppDbContext _context;

        public RefundRequestRepository(AppDbContext context)
        {
            _context = context;
        }

        private IQueryable<RefundRequest> WithDetails()
        {
            return _context.RefundRequests.AsNoTracking()
                .Include(r => r.Payment)
                .ThenInclude(p => p!.Order)
                .Include(r => r.RequestedByEmployee)
                .ThenInclude(e => e!.User)
                .Include(r => r.ReviewedByEmployee)
                .ThenInclude(e => e!.User);
        }

        public async Task<RefundRequest?> GetRequestById(int id)
        {
            return await WithDetails().FirstOrDefaultAsync(r => r.Id == id);
        }

        public async Task<IEnumerable<RefundRequest>> GetRequestsByBranchId(int branchId, RefundRequestStatus? status)
        {
            return await WithDetails()
                .Where(r => r.Payment!.Order!.BranchId == branchId && (status == null || r.Status == status))
                .OrderByDescending(r => r.Id)
                .ToListAsync();
        }

        public async Task<bool> HasPendingRequest(int paymentId)
        {
            return await _context.RefundRequests
                .AnyAsync(r => r.PaymentId == paymentId && r.Status == RefundRequestStatus.Pending);
        }

        public async Task CreateRequest(RefundRequest request)
        {
            await _context.RefundRequests.AddAsync(request);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> TryReview(int id, RefundRequestStatus decision, int reviewerId, string? note)
        {
            return await Decide(r => r.Id == id, decision, reviewerId, note) == 1;
        }

        public async Task ApprovePending(int paymentId, int reviewerId, string note)
        {
            await Decide(r => r.PaymentId == paymentId, RefundRequestStatus.Approved, reviewerId, note);
        }

        public async Task ClearEmployee(int employeeId)
        {
            await _context.RefundRequests
                .Where(r => r.RequestedByEmployeeId == employeeId)
                .ExecuteUpdateAsync(u => u.SetProperty(r => r.RequestedByEmployeeId, (int?)null));
            await _context.RefundRequests
                .Where(r => r.ReviewedByEmployeeId == employeeId)
                .ExecuteUpdateAsync(u => u.SetProperty(r => r.ReviewedByEmployeeId, (int?)null));
        }

        private async Task<int> Decide(Expression<Func<RefundRequest, bool>> which, RefundRequestStatus decision, int reviewerId, string? note)
        {
            return await _context.RefundRequests
                .Where(which)
                .Where(r => r.Status == RefundRequestStatus.Pending)
                .ExecuteUpdateAsync(u => u
                    .SetProperty(r => r.Status, decision)
                    .SetProperty(r => r.ReviewedByEmployeeId, reviewerId)
                    .SetProperty(r => r.ReviewNote, note)
                    .SetProperty(r => r.ReviewedAt, DateTime.UtcNow));
        }
    }
}
