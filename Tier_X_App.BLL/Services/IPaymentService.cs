using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IPaymentService
    {
        Task<PaymentDto> CreatePayment(CreatePaymentDto dto, UserDto actor);
        Task<List<PaymentDto>> GetPaymentsForOrder(int orderId, UserDto actor);
        Task<List<PaymentDto>> GetPaymentsByCustomerId(string customerId);
        Task<List<PaymentDto>> GetPaymentsByBranchId(int branchId);
        Task UpdatePaymentStatus(int paymentId, UpdatePaymentStatusDto dto, int employeeBranchId);
    }
}
