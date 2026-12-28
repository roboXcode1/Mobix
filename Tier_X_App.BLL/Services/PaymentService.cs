using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class PaymentService : IPaymentService
    {
        private readonly IPaymentRepository _repo;
        private readonly IOrderRepository _orderRepo;

        private readonly IUnitOfWork _unitOfWork;

        private static readonly HashSet<string> ValidPaymentStatuses = new()
        {
            "Pending", "Paid", "Failed", "Refunded", "Cancelled"
        };

        private static readonly Dictionary<string, HashSet<string>> AllowedTransitions = new()
        {
            ["Pending"] = new HashSet<string> { "Paid", "Failed", "Cancelled" },
            ["Paid"] = new HashSet<string> { "Refunded" }
        };

        public PaymentService(IPaymentRepository repo, IOrderRepository orderRepo, IUnitOfWork unitOfWork)
        {
            _repo = repo;
            _orderRepo = orderRepo;
            _unitOfWork = unitOfWork;
        }

        public async Task<IEnumerable<Payment>> GetPayments()
        {
            return await _repo.GetPayments();
        }

        public async Task<Payment?> GetPaymentById(int id)
        {
            return await _repo.GetPaymentById(id);
        }

        public async Task<IEnumerable<Payment>> GetPaymentsByOrderId(int orderId)
        {
            return await _repo.GetPaymentsByOrderId(orderId);
        }

        public async Task<IEnumerable<Payment>> GetPaymentsByCustomerId(string customerId)
        {
            return await _repo.GetPaymentsByCustomerId(customerId);
        }

        public async Task<IEnumerable<Payment>> GetPaymentsByBranchId(int branchId)
        {
            return await _repo.GetPaymentsByBranchId(branchId);
        }

        public async Task<Payment> CreatePayment(int orderId, string customerId, string paymentMethod, string? transactionId)
        {
            if (string.IsNullOrWhiteSpace(paymentMethod))
                throw new ArgumentException("Payment method is required");

            var order = await _orderRepo.GetOrderById(orderId);
            if (order == null)
                throw new KeyNotFoundException("Order not found");

            if (order.CustomerId != customerId)
                throw new UnauthorizedAccessException("You can only create payments for your own orders");

            if (!string.IsNullOrWhiteSpace(transactionId))
            {
                var duplicateTx = await _repo.GetPaymentByTransactionId(transactionId.Trim());
                if (duplicateTx != null)
                    throw new InvalidOperationException("Transaction ID already exists");
            }

            var payment = new Payment
            {
                OrderId = orderId,
                Amount = order.TotalAmount,
                PaymentMethod = paymentMethod.Trim(),
                TransactionId = string.IsNullOrWhiteSpace(transactionId) ? null : transactionId.Trim(),
                Status = "Pending"
            };

            await _unitOfWork.InTransaction(async () =>
            {
                // The lock makes simultaneous payments for one order wait for each other
                if (!await _orderRepo.TryLockOpenOrder(orderId))
                    throw new InvalidOperationException("Cannot pay for a cancelled or rejected order");

                if (await _repo.HasPaymentWithStatus(orderId, "Pending", "Paid"))
                    throw new InvalidOperationException("This order already has a payment");

                await _repo.CreatePayment(payment);
            });
            return payment;
        }

        public async Task UpdatePaymentStatus(int paymentId, string newStatus, int employeeBranchId)
        {
            if (!ValidPaymentStatuses.Contains(newStatus))
                throw new ArgumentException($"Invalid payment status '{newStatus}'");

            var payment = await _repo.GetPaymentById(paymentId);
            if (payment == null || payment.Order == null)
                throw new KeyNotFoundException("Payment not found");

            if (payment.Order.BranchId != employeeBranchId)
                throw new UnauthorizedAccessException("You can only manage payments for orders in your assigned branch");

            if (!AllowedTransitions.TryGetValue(payment.Status, out var validNextStatuses) || !validNextStatuses.Contains(newStatus))
                throw new InvalidOperationException($"Cannot change payment status from '{payment.Status}' to '{newStatus}'");

            if (!await _repo.TryChangeStatus(payment.Id, payment.Status, newStatus))
                throw new InvalidOperationException("This payment was just changed by someone else. Refresh and try again");
        }
    }
}
