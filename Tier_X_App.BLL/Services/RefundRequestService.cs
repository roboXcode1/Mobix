using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class RefundRequestService : IRefundRequestService
    {
        private readonly IRefundRequestRepository _repo;
        private readonly IPaymentRepository _paymentRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;

        public RefundRequestService(IRefundRequestRepository repo, IPaymentRepository paymentRepo, IUnitOfWork unitOfWork, IMapper mapper)
        {
            _repo = repo;
            _paymentRepo = paymentRepo;
            _unitOfWork = unitOfWork;
            _mapper = mapper;
        }

        public async Task<RefundRequestDto> CreateRequest(CreateRefundRequestDto dto, UserDto actor)
        {
            if (string.IsNullOrWhiteSpace(dto.Reason))
                throw new BadRequestException("Reason is required");

            var payment = await _paymentRepo.GetPaymentById(dto.PaymentId);
            if (payment?.Order == null)
                throw new NotFoundException("Payment not found");
            if (payment.Order.BranchId != actor.BranchId)
                throw new ForbiddenException("You can only request refunds for payments in your assigned branch");

            var request = new RefundRequest
            {
                PaymentId = payment.Id,
                RequestedByEmployeeId = actor.EmployeeId,
                Reason = dto.Reason.Trim()
            };

            await _unitOfWork.InTransaction(async () =>
            {
                // The lock makes simultaneous requests and refunds of one payment wait for each other
                if (!await _paymentRepo.TryLockPaidPayment(payment.Id))
                    throw new ConflictException("Only a paid payment can be refunded");
                if (await _repo.HasPendingRequest(payment.Id))
                    throw new ConflictException("This payment already has a pending refund request");

                await _repo.CreateRequest(request);
            });

            return await Read(request.Id);
        }

        public async Task<List<RefundRequestDto>> GetRequestsByBranchId(int branchId, string? status)
        {
            RefundRequestStatus? wanted = string.IsNullOrWhiteSpace(status)
                ? null
                : EnumText.Parse<RefundRequestStatus>(status, "refund request status");

            return _mapper.Map<List<RefundRequestDto>>(await _repo.GetRequestsByBranchId(branchId, wanted));
        }

        public async Task<RefundRequestDto> Approve(int id, ReviewRefundRequestDto dto, UserDto manager)
        {
            var request = await FindPending(id, manager);

            await _unitOfWork.InTransaction(async () =>
            {
                // The payment first, in the same order as a direct refund, so that the two cannot deadlock
                if (!await _paymentRepo.TryChangeStatus(request.PaymentId, PaymentStatus.Paid, PaymentStatus.Refunded, null))
                    throw new ConflictException("This payment is no longer paid, so it cannot be refunded");

                await Review(id, RefundRequestStatus.Approved, manager, Clean(dto.Note));
            });

            return await Read(id);
        }

        public async Task<RefundRequestDto> Reject(int id, ReviewRefundRequestDto dto, UserDto manager)
        {
            await FindPending(id, manager);
            var note = Clean(dto.Note) ?? throw new BadRequestException("Give a reason for rejecting the request");

            await Review(id, RefundRequestStatus.Rejected, manager, note);
            return await Read(id);
        }

        private async Task<RefundRequest> FindPending(int id, UserDto manager)
        {
            Access.RequireBranchManager(manager);

            var request = await _repo.GetRequestById(id) ?? throw new NotFoundException("Refund request not found");
            if (request.Payment?.Order?.BranchId != manager.BranchId)
                throw new ForbiddenException("You can only review refund requests for your assigned branch");
            if (request.Status != RefundRequestStatus.Pending)
                throw new ConflictException($"This request is already {request.Status.ToString().ToLower()}");

            return request;
        }

        private async Task Review(int id, RefundRequestStatus decision, UserDto manager, string? note)
        {
            if (!await _repo.TryReview(id, decision, manager.EmployeeId!.Value, note))
                throw new ConflictException("This request was just reviewed by someone else. Refresh and try again");
        }

        private async Task<RefundRequestDto> Read(int id) =>
            _mapper.Map<RefundRequestDto>(await _repo.GetRequestById(id));

        private static string? Clean(string? note) => string.IsNullOrWhiteSpace(note) ? null : note.Trim();
    }
}
