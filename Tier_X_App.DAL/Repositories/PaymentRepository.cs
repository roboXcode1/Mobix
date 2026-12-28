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

        public async Task<IEnumerable<Payment>> GetPayments()
        {
            return await _context.Payments
                .Include(p => p.Order)
                .ToListAsync();
        }

        public async Task<Payment?> GetPaymentById(int id)
        {
            return await _context.Payments
                .Include(p => p.Order)
                .FirstOrDefaultAsync(p => p.Id == id);
        }

        public async Task<IEnumerable<Payment>> GetPaymentsByOrderId(int orderId)
        {
            return await _context.Payments
                .Include(p => p.Order)
                .Where(p => p.OrderId == orderId)
                .ToListAsync();
        }

        public async Task<IEnumerable<Payment>> GetPaymentsByCustomerId(string customerId)
        {
            return await _context.Payments
                .Include(p => p.Order)
                .Where(p => p.Order != null && p.Order.CustomerId == customerId)
                .ToListAsync();
        }

        public async Task<IEnumerable<Payment>> GetPaymentsByBranchId(int branchId)
        {
            return await _context.Payments
                .Include(p => p.Order)
                .Where(p => p.Order != null && p.Order.BranchId == branchId)
                .ToListAsync();
        }

        public async Task<Payment?> GetPaymentByTransactionId(string transactionId)
        {
            return await _context.Payments
                .Include(p => p.Order)
                .FirstOrDefaultAsync(p => p.TransactionId == transactionId);
        }

        public async Task CreatePayment(Payment payment)
        {
            await _context.Payments.AddAsync(payment);
            await _context.SaveChangesAsync();
        }

        public async Task UpdatePayment(Payment payment)
        {
            // Already tracked: saves only the changed columns
            await _context.SaveChangesAsync();
        }

        public async Task<bool> HasPaymentWithStatus(int orderId, params string[] statuses)
        {
            var wanted = statuses.ToList();
            return await _context.Payments.AnyAsync(p => p.OrderId == orderId && wanted.Contains(p.Status));
        }

        public async Task<bool> TryChangeStatus(int id, string fromStatus, string toStatus)
        {
            return await _context.Payments
                .Where(p => p.Id == id && p.Status == fromStatus)
                .ExecuteUpdateAsync(u => u.SetProperty(p => p.Status, toStatus)) == 1;
        }

        public async Task CancelPendingPayments(int orderId)
        {
            await _context.Payments
                .Where(p => p.OrderId == orderId && p.Status == "Pending")
                .ExecuteUpdateAsync(u => u.SetProperty(p => p.Status, "Cancelled"));
        }
    }
}
