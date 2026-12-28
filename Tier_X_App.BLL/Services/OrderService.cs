using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class OrderService : IOrderService
    {
        private readonly IOrderRepository _orderRepo;
        private readonly IOrderItemRepository _orderItemRepo;
        private readonly ICartRepository _cartRepo;
        private readonly ICartItemRepository _cartItemRepo;
        private readonly IStockRepository _stockRepo;
        private readonly IBranchRepository _branchRepo;
        private readonly IPaymentRepository _paymentRepo;
        private readonly IUnitOfWork _unitOfWork;

        private static readonly Dictionary<string, HashSet<string>> AllowedTransitions = new()
        {
            ["Pending"] = new HashSet<string> { "Confirmed", "Rejected", "Cancelled" },
            ["Confirmed"] = new HashSet<string> { "Processing", "Cancelled" },
            ["Processing"] = new HashSet<string> { "Shipped" },
            ["Shipped"] = new HashSet<string> { "Delivered" }
        };

        public OrderService(
            IOrderRepository orderRepo,
            IOrderItemRepository orderItemRepo,
            ICartRepository cartRepo,
            ICartItemRepository cartItemRepo,
            IStockRepository stockRepo,
            IBranchRepository branchRepo,
            IPaymentRepository paymentRepo,
            IUnitOfWork unitOfWork)
        {
            _orderRepo = orderRepo;
            _orderItemRepo = orderItemRepo;
            _cartRepo = cartRepo;
            _cartItemRepo = cartItemRepo;
            _stockRepo = stockRepo;
            _branchRepo = branchRepo;
            _paymentRepo = paymentRepo;
            _unitOfWork = unitOfWork;
        }

        public async Task<IEnumerable<Order>> GetOrders()
        {
            return await _orderRepo.GetOrders();
        }

        public async Task<Order?> GetOrderById(int id)
        {
            return await _orderRepo.GetOrderById(id);
        }

        public async Task<IEnumerable<Order>> GetOrdersByCustomerId(string customerId)
        {
            return await _orderRepo.GetOrdersByCustomerId(customerId);
        }

        public async Task<IEnumerable<Order>> GetOrdersByBranchId(int branchId)
        {
            return await _orderRepo.GetOrdersByBranchId(branchId);
        }

        public async Task<Order> CheckoutFromCart(string customerId, int branchId, string shippingAddress)
        {
            if (string.IsNullOrWhiteSpace(shippingAddress))
                throw new ArgumentException("Shipping address is required");

            var branch = await _branchRepo.GetBranchById(branchId);
            if (branch == null)
                throw new KeyNotFoundException("Branch not found");

            var cart = await _cartRepo.GetActiveCartByCustomerId(customerId);
            if (cart == null || cart.CartItems.Count == 0)
                throw new InvalidOperationException("Cart is empty");

            decimal totalAmount = 0m;
            var orderItems = new List<OrderItem>();

            foreach (var item in cart.CartItems)
            {
                if (item.Product == null)
                    throw new KeyNotFoundException($"Product {item.ProductId} not found");

                if (item.Quantity <= 0 || item.Quantity > BusinessLimits.MaxCartQuantity)
                    throw new InvalidOperationException($"Invalid quantity for product '{item.Product.Name}' in the cart");

                var stock = await _stockRepo.GetStockByProductAndBranch(item.ProductId, branchId);
                if (stock == null || stock.Quantity < item.Quantity)
                    throw new InvalidOperationException($"Insufficient stock for product '{item.Product.Name}' in the selected branch");

                totalAmount += item.Product.Price * item.Quantity;

                orderItems.Add(new OrderItem
                {
                    ProductId = item.ProductId,
                    Quantity = item.Quantity,
                    UnitPrice = item.Product.Price
                });
            }

            var order = new Order
            {
                CustomerId = customerId,
                BranchId = branchId,
                OrderDate = DateTime.UtcNow,
                TotalAmount = totalAmount,
                Status = "Pending",
                ShippingAddress = shippingAddress.Trim()
            };

            await _unitOfWork.InTransaction(async () =>
            {
                // Clearing first means a second checkout of the same cart finds nothing left to order
                if (await _cartItemRepo.ClearCartItems(cart.Id) != orderItems.Count)
                    throw new InvalidOperationException("Your cart has changed. Please review it and try again");

                await _orderRepo.CreateOrder(order);

                foreach (var orderItem in orderItems)
                {
                    orderItem.OrderId = order.Id;
                }

                await _orderItemRepo.CreateOrderItems(orderItems);
            });

            return (await _orderRepo.GetOrderById(order.Id))!;
        }

        public async Task UpdateOrderStatus(int orderId, string newStatus, int employeeBranchId)
        {
            var order = await _orderRepo.GetOrderById(orderId);
            if (order == null)
                throw new KeyNotFoundException("Order not found");

            if (order.BranchId != employeeBranchId)
                throw new UnauthorizedAccessException("You can only process orders for your assigned branch");

            if (!AllowedTransitions.TryGetValue(order.Status, out var validNextStatuses) || !validNextStatuses.Contains(newStatus))
                throw new InvalidOperationException($"Cannot change order status from '{order.Status}' to '{newStatus}'");

            await _unitOfWork.InTransaction(async () =>
            {
                await ChangeStatus(order, newStatus);

                // Deduct stock on confirmation. Fixed product order avoids deadlocks between orders.
                if (order.Status == "Pending" && newStatus == "Confirmed")
                {
                    foreach (var item in order.OrderItems.OrderBy(i => i.ProductId))
                    {
                        if (!await _stockRepo.TryDeductStock(item.ProductId, order.BranchId, item.Quantity))
                            throw new InvalidOperationException($"Insufficient stock for product '{item.Product?.Name}' to confirm order");
                    }
                }

                // Restore stock if a confirmed order is cancelled
                if (order.Status == "Confirmed" && newStatus == "Cancelled")
                {
                    foreach (var item in order.OrderItems.OrderBy(i => i.ProductId))
                    {
                        if (!await _stockRepo.TryAddStock(item.ProductId, order.BranchId, item.Quantity, int.MaxValue))
                            throw new InvalidOperationException($"Could not return product '{item.Product?.Name}' to stock");
                    }
                }

                if (newStatus == "Cancelled" || newStatus == "Rejected")
                    await _paymentRepo.CancelPendingPayments(order.Id);
            });
        }

        // Fails if someone else changed the order after it was read
        private async Task ChangeStatus(Order order, string newStatus)
        {
            if (!await _orderRepo.TryChangeStatus(order.Id, order.Status, newStatus))
                throw new InvalidOperationException("This order was just changed by someone else. Refresh and try again");
        }

        public async Task CancelCustomerOrder(int orderId, string customerId)
        {
            var order = await _orderRepo.GetOrderById(orderId);
            if (order == null)
                throw new KeyNotFoundException("Order not found");

            if (order.CustomerId != customerId)
                throw new UnauthorizedAccessException("You can only cancel your own orders");

            if (order.Status != "Pending")
                throw new InvalidOperationException("Only pending orders can be cancelled by the customer");

            await _unitOfWork.InTransaction(async () =>
            {
                await ChangeStatus(order, "Cancelled");

                if (await _paymentRepo.HasPaymentWithStatus(order.Id, "Paid"))
                    throw new InvalidOperationException("This order is already paid. Ask the branch to cancel and refund it");

                await _paymentRepo.CancelPendingPayments(order.Id);
            });
        }
    }
}
