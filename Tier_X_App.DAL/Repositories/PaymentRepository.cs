using Microsoft.EntityFrameworkCore;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public class PaymentRepository : IPaymentRepository
    {
        private readonly AppDbContext _context;

        public PaymentRepository(AppDbContext context)
        {
            _context = context;
        }

        private IQueryable<Payment> WithOrder()
        {
            return _context.Payments.AsNoTracking().Include(p => p.Order);
        }

        public async Task<Payment?> GetPaymentById(int id)
        {
            return await WithOrder().FirstOrDefaultAsync(p => p.Id == id);
        }

        public async Task<IEnumerable<Payment>> GetPaymentsByOrderId(int orderId)
        {
            return await WithOrder().Where(p => p.OrderId == orderId).OrderBy(p => p.Id).ToListAsync();
        }

        public async Task<IEnumerable<Payment>> GetPaymentsByCustomerId(string customerId)
        {
            return await WithOrder()
                .Where(p => p.Order!.CustomerId == customerId)
                .OrderByDescending(p => p.Id)
                .ToListAsync();
        }

        public async Task<IEnumerable<Payment>> GetPaymentsByBranchId(int branchId)
        {
            return await WithOrder()
                .Where(p => p.Order!.BranchId == branchId)
                .OrderByDescending(p => p.Id)
                .ToListAsync();
        }

        public async Task<bool> TransactionIdExists(string transactionId)
        {
            return await _context.Payments.AnyAsync(p => p.TransactionId == transactionId);
        }

        public async Task CreatePayment(Payment payment)
        {
            await _context.Payments.AddAsync(payment);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> HasPaymentWithStatus(int orderId, params PaymentStatus[] statuses)
        {
            var wanted = statuses.ToList();
            return await _context.Payments.AnyAsync(p => p.OrderId == orderId && wanted.Contains(p.Status));
        }

        public async Task<decimal> SumAmounts(int orderId, params PaymentStatus[] statuses)
        {
            var wanted = statuses.ToList();
            return await _context.Payments
                .Where(p => p.OrderId == orderId && wanted.Contains(p.Status))
                .SumAsync(p => p.Amount);
        }

        public async Task<bool> TryChangeStatus(int id, PaymentStatus fromStatus, PaymentStatus toStatus, DateTime? paidAt)
        {
            return await _context.Payments
                .Where(p => p.Id == id && p.Status == fromStatus)
                .ExecuteUpdateAsync(u => u
                    .SetProperty(p => p.Status, toStatus)
                    .SetProperty(p => p.PaidAt, p => paidAt ?? p.PaidAt)) == 1;
        }

        public async Task CancelPendingPayments(int orderId)
        {
            await _context.Payments
                .Where(p => p.OrderId == orderId && p.Status == PaymentStatus.Pending)
                .ExecuteUpdateAsync(u => u.SetProperty(p => p.Status, PaymentStatus.Cancelled));
        }
    }
}
