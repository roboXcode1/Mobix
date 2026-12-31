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
        private readonly IRefundRequestRepository _refundRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;

        private static readonly Dictionary<PaymentStatus, PaymentStatus[]> AllowedTransitions = new()
        {
            [PaymentStatus.Pending] = [PaymentStatus.Paid, PaymentStatus.Failed, PaymentStatus.Cancelled],
            [PaymentStatus.Paid] = [PaymentStatus.Refunded]
        };

        public PaymentService(
            IPaymentRepository repo,
            IOrderRepository orderRepo,
            IRefundRequestRepository refundRepo,
            IUnitOfWork unitOfWork,
            IMapper mapper)
        {
            _repo = repo;
            _orderRepo = orderRepo;
            _refundRepo = refundRepo;
            _unitOfWork = unitOfWork;
            _mapper = mapper;
        }

        public async Task<PaymentDto> CreatePayment(CreatePaymentDto dto, UserDto actor)
        {
            // Sales Employees record a payment as part of an in-store sale
            if (Access.IsSalesEmployee(actor))
                throw new ForbiddenException("Forbidden: Branch Manager access required");

            var order = await FindVisibleOrder(dto.OrderId, actor);
            var (method, transactionId) = await PaymentRules.Read(_repo, dto.PaymentMethod, dto.TransactionId);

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

                // A refund after delivery settles that amount; before delivery the customer may pay again
                PaymentStatus[] settled = order.Status == OrderStatus.Delivered
                    ? [PaymentStatus.Pending, PaymentStatus.Paid, PaymentStatus.Refunded]
                    : [PaymentStatus.Pending, PaymentStatus.Paid];
                var committed = await _repo.SumAmounts(order.Id, settled);
                var remaining = order.TotalAmount - committed;
                if (remaining <= 0)
                    throw new ConflictException("This order is already paid, waiting for confirmation or refunded");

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

        public async Task UpdatePaymentStatus(int paymentId, UpdatePaymentStatusDto dto, UserDto actor)
        {
            var newStatus = EnumText.Parse<PaymentStatus>(dto.Status, "payment status");

            var payment = await _repo.GetPaymentById(paymentId);
            if (payment?.Order == null)
                throw new NotFoundException("Payment not found");

            if (payment.Order.BranchId != actor.BranchId)
                throw new ForbiddenException("You can only manage payments for orders in your assigned branch");
            if (Access.IsSalesEmployee(actor) && newStatus != PaymentStatus.Paid)
                throw new ForbiddenException($"Forbidden: only a Branch Manager can set a payment to '{newStatus}'");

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

                if (newStatus == PaymentStatus.Refunded)
                    await _refundRepo.ApprovePending(payment.Id, actor.EmployeeId!.Value, "Refunded directly by the manager");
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
