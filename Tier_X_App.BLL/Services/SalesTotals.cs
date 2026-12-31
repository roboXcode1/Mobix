using Tier_X_App.BLL.DTOs;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.BLL.Services
{
    internal static class SalesTotals
    {
        // What the orders are worth without the money that was refunded. An order paid again after a refund counts again.
        public static decimal WithoutRefunds(IEnumerable<OrderDto> orders) => orders.Sum(order =>
        {
            var unpaid = Math.Max(0, order.TotalAmount - Sum(order, PaymentStatus.Paid));
            return order.TotalAmount - Math.Min(Sum(order, PaymentStatus.Refunded), unpaid);
        });

        private static decimal Sum(OrderDto order, PaymentStatus status) =>
            order.Payments.Where(p => p.Status == status.ToString()).Sum(p => p.Amount);
    }
}
