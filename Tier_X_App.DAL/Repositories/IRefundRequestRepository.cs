using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public interface IRefundRequestRepository
    {
        // With its payment, order and employees
        Task<RefundRequest?> GetRequestById(int id);
        Task<IEnumerable<RefundRequest>> GetRequestsByBranchId(int branchId, RefundRequestStatus? status);
        Task<bool> HasPendingRequest(int paymentId);
        Task CreateRequest(RefundRequest request);

        // Decides the request only if it is still pending
        Task<bool> TryReview(int id, RefundRequestStatus decision, int reviewerId, string? note);
        // Approves the payment's pending request, if there is one
        Task ApprovePending(int paymentId, int reviewerId, string note);
        // Keeps the requests of an employee who is being removed
        Task ClearEmployee(int employeeId);
    }
}
