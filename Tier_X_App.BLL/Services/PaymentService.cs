using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class PaymentService : IPaymentService
    {
        private readonly IPaymentRepository _repo;
        private readonly IOrderRepository _orderRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;

        private static readonly Dictionary<PaymentStatus, PaymentStatus[]> AllowedTransitions = new()
        {
            [PaymentStatus.Pending] = [PaymentStatus.Paid, PaymentStatus.Failed, PaymentStatus.Cancelled],
            [PaymentStatus.Paid] = [PaymentStatus.Refunded]
        };

        public PaymentService(IPaymentRepository repo, IOrderRepository orderRepo, IUnitOfWork unitOfWork, IMapper mapper)
        {
            _repo = repo;
            _orderRepo = orderRepo;
            _unitOfWork = unitOfWork;
            _mapper = mapper;
        }

        public async Task<PaymentDto> CreatePayment(CreatePaymentDto dto, UserDto actor)
        {
            var method = EnumText.Parse<PaymentMethod>(dto.PaymentMethod, "payment method");
            var order = await FindVisibleOrder(dto.OrderId, actor);

            var transactionId = string.IsNullOrWhiteSpace(dto.TransactionId) ? null : dto.TransactionId.Trim();
            if (method != PaymentMethod.Cash && transactionId == null)
                throw new BadRequestException("TransactionId is required for non-cash payments");
            if (transactionId != null && await _repo.TransactionIdExists(transactionId))
                throw new ConflictException("Transaction ID already exists");

            if (dto.Amount is decimal asked && (asked <= 0 || decimal.Round(asked, 2) != asked))
                throw new BadRequestException("Amount must be greater than zero with at most 2 decimals");

            var payment = new Payment
            {
                OrderId = order.Id,
                PaymentMethod = method,
                TransactionId = transactionId,
                Status = PaymentStatus.Pending
            };

            await _unitOfWork.InTransaction(async () =>
            {
                // The lock makes simultaneous payments for one order wait for each other
                if (!await _orderRepo.TryLockOpenOrder(order.Id))
                    throw new ConflictException("Cannot pay for a cancelled or rejected order");

                var committed = await _repo.SumAmounts(order.Id, PaymentStatus.Pending, PaymentStatus.Paid);
                var remaining = order.TotalAmount - committed;
                if (remaining <= 0)
                    throw new ConflictException("This order's payments already cover its total");

                payment.Amount = dto.Amount ?? remaining;
                if (payment.Amount > remaining)
                    throw new ConflictException($"Amount cannot be more than the unpaid {remaining:0.00}");

                await _repo.CreatePayment(payment);
            });

            return _mapper.Map<PaymentDto>(payment);
        }

        public async Task<List<PaymentDto>> GetPaymentsForOrder(int orderId, UserDto actor)
        {
            await FindVisibleOrder(orderId, actor);
            return _mapper.Map<List<PaymentDto>>(await _repo.GetPaymentsByOrderId(orderId));
        }

        public async Task<List<PaymentDto>> GetPaymentsByCustomerId(string customerId)
        {
            return _mapper.Map<List<PaymentDto>>(await _repo.GetPaymentsByCustomerId(customerId));
        }

        public async Task<List<PaymentDto>> GetPaymentsByBranchId(int branchId)
        {
            return _mapper.Map<List<PaymentDto>>(await _repo.GetPaymentsByBranchId(branchId));
        }

        public async Task UpdatePaymentStatus(int paymentId, UpdatePaymentStatusDto dto, int employeeBranchId)
        {
            var newStatus = EnumText.Parse<PaymentStatus>(dto.Status, "payment status");

            var payment = await _repo.GetPaymentById(paymentId);
            if (payment?.Order == null)
                throw new NotFoundException("Payment not found");

            if (payment.Order.BranchId != employeeBranchId)
                throw new ForbiddenException("You can only manage payments for orders in your assigned branch");

            if (!AllowedTransitions.TryGetValue(payment.Status, out var validNext) || !validNext.Contains(newStatus))
                throw new ConflictException($"Cannot change payment status from '{payment.Status}' to '{newStatus}'");

            await _unitOfWork.InTransaction(async () =>
            {
                DateTime? paidAt = null;
                if (newStatus == PaymentStatus.Paid)
                {
                    if (!await _orderRepo.TryLockOpenOrder(payment.OrderId))
                        throw new ConflictException("Cannot pay for a cancelled or rejected order");

                    var paid = await _repo.SumAmounts(payment.OrderId, PaymentStatus.Paid);
                    if (paid + payment.Amount > payment.Order.TotalAmount)
                        throw new ConflictException("Completed payments cannot exceed the order total");

                    paidAt = DateTime.UtcNow;
                }

                if (!await _repo.TryChangeStatus(payment.Id, payment.Status, newStatus, paidAt))
                    throw new ConflictException("This payment was just changed by someone else. Refresh and try again");
            });
        }

        private async Task<Order> FindVisibleOrder(int orderId, UserDto actor)
        {
            var order = await _orderRepo.GetOrderById(orderId) ?? throw new NotFoundException("Order not found");
            if (!Access.CanSee(actor, order))
                throw new ForbiddenException("Forbidden: you cannot access this order's payments");

            return order;
        }
    }
}
