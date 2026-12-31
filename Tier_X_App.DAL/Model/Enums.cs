namespace Tier_X_App.DAL.Model
{
    // All enums are stored as their names (see EF/Configurations)
    public enum UserRole
    {
        Customer,
        Employee
    }

    public enum CartStatus
    {
        Active,
        Completed
    }

    public enum OrderStatus
    {
        Pending,
        Confirmed,
        Rejected,
        Processing,
        Shipped,
        Delivered,
        Cancelled
    }

    public enum PaymentMethod
    {
        Cash,
        Card,
        MobileBanking,
        BankTransfer
    }

    public enum RefundRequestStatus
    {
        Pending,
        Approved,
        Rejected
    }

    public enum PaymentStatus
    {
        Pending,
        Paid,
        Failed,
        Refunded,
        Cancelled
    }
}
