using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IRefundRequestService
    {
        Task<RefundRequestDto> CreateRequest(CreateRefundRequestDto dto, UserDto actor);
        Task<List<RefundRequestDto>> GetRequestsByBranchId(int branchId, string? status);
        // Also marks the payment as refunded
        Task<RefundRequestDto> Approve(int id, ReviewRefundRequestDto dto, UserDto manager);
        Task<RefundRequestDto> Reject(int id, ReviewRefundRequestDto dto, UserDto manager);
    }
}
