using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    internal static class PaymentRules
    {
        // Reads how a payment is made. Only cash can go without a transaction ID, and an ID is used once.
        public static async Task<(PaymentMethod Method, string? TransactionId)> Read(IPaymentRepository repo, string? methodName, string? id)
        {
            var method = EnumText.Parse<PaymentMethod>(methodName, "payment method");
            var transactionId = string.IsNullOrWhiteSpace(id) ? null : id.Trim();

            if (method != PaymentMethod.Cash && transactionId == null)
                throw new BadRequestException("TransactionId is required for non-cash payments");
            if (transactionId != null && await repo.TransactionIdExists(transactionId))
                throw new ConflictException("Transaction ID already exists");

            return (method, transactionId);
        }
    }
}
