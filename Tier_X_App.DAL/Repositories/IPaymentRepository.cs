using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public interface IPaymentRepository
    {
        // With its order
        Task<Payment?> GetPaymentById(int id);
        Task<IEnumerable<Payment>> GetPaymentsByOrderId(int orderId);
        Task<IEnumerable<Payment>> GetPaymentsByCustomerId(string customerId);
        Task<IEnumerable<Payment>> GetPaymentsByBranchId(int branchId);
        Task<bool> TransactionIdExists(string transactionId);
        Task CreatePayment(Payment payment);

        Task<bool> HasPaymentWithStatus(int orderId, params PaymentStatus[] statuses);
        Task<decimal> SumAmounts(int orderId, params PaymentStatus[] statuses);
        Task<bool> TryChangeStatus(int id, PaymentStatus fromStatus, PaymentStatus toStatus, DateTime? paidAt);
        // Locks the payment row until the transaction ends. False = it is not paid.
        Task<bool> TryLockPaidPayment(int id);
        Task CancelPendingPayments(int orderId);
    }
}
