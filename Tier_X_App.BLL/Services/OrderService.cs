using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class OrderService : IOrderService
    {
        private readonly IOrderRepository _orderRepo;
        private readonly ICartRepository _cartRepo;
        private readonly ICartItemRepository _cartItemRepo;
        private readonly IProductVariantRepository _variantRepo;
        private readonly IStockRepository _stockRepo;
        private readonly IBranchRepository _branchRepo;
        private readonly IEmployeeRepository _employeeRepo;
        private readonly IApplicationUserRepository _userRepo;
        private readonly IPaymentRepository _paymentRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;

        private static readonly Dictionary<OrderStatus, OrderStatus[]> AllowedTransitions = new()
        {
            [OrderStatus.Pending] = [OrderStatus.Confirmed, OrderStatus.Rejected, OrderStatus.Cancelled],
            [OrderStatus.Confirmed] = [OrderStatus.Processing, OrderStatus.Cancelled],
            [OrderStatus.Processing] = [OrderStatus.Shipped],
            [OrderStatus.Shipped] = [OrderStatus.Delivered]
        };

        public OrderService(
            IOrderRepository orderRepo,
            ICartRepository cartRepo,
            ICartItemRepository cartItemRepo,
            IProductVariantRepository variantRepo,
            IStockRepository stockRepo,
            IBranchRepository branchRepo,
            IEmployeeRepository employeeRepo,
            IApplicationUserRepository userRepo,
            IPaymentRepository paymentRepo,
            IUnitOfWork unitOfWork,
            IMapper mapper)
        {
            _orderRepo = orderRepo;
            _cartRepo = cartRepo;
            _cartItemRepo = cartItemRepo;
            _variantRepo = variantRepo;
            _stockRepo = stockRepo;
            _branchRepo = branchRepo;
            _employeeRepo = employeeRepo;
            _userRepo = userRepo;
            _paymentRepo = paymentRepo;
            _unitOfWork = unitOfWork;
            _mapper = mapper;
        }

        public async Task<OrderDto> GetOrder(int id, UserDto actor)
        {
            var order = await Find(id);
            if (!Access.CanSee(actor, order))
                throw new ForbiddenException("Forbidden: you cannot view this order");

            return _mapper.Map<OrderDto>(order);
        }

        public async Task<List<OrderDto>> GetOrdersByCustomerId(string customerId)
        {
            return _mapper.Map<List<OrderDto>>(await _orderRepo.GetOrdersByCustomerId(customerId));
        }

        public async Task<List<OrderDto>> GetOrdersByBranchId(int branchId)
        {
            return _mapper.Map<List<OrderDto>>(await _orderRepo.GetOrdersByBranchId(branchId));
        }

        public async Task<OrderDto> Checkout(string customerId, CheckoutDto dto)
        {
            if (string.IsNullOrWhiteSpace(customerId))
                throw new BadRequestException("Customer is required for an online order");
            if (string.IsNullOrWhiteSpace(dto.ShippingAddress))
                throw new BadRequestException("Shipping address is required");

            await EnsureBranch(dto.BranchId);

            var cart = await _cartRepo.GetActiveCartByCustomerId(customerId);
            if (cart == null || cart.CartItems.Count == 0)
                throw new BadRequestException("Cart is empty");

            var order = new Order
            {
                CustomerId = customerId,
                BranchId = dto.BranchId,
                ShippingAddress = dto.ShippingAddress.Trim(),
                Status = OrderStatus.Pending
            };

            await _unitOfWork.InTransaction(async () =>
            {
                // Completing first means a second checkout of the same cart cannot get through
                if (!await _cartRepo.TryCompleteCart(cart.Id))
                    throw new ConflictException("This cart has already been checked out");

                var items = await _cartItemRepo.GetCartItemsByCartId(cart.Id);
                await Place(order, items.Select(i => (i.ProductVariantId, i.Quantity)).ToList());
            });

            return _mapper.Map<OrderDto>(await Find(order.Id));
        }

        public async Task<OrderDto> CreateInStoreSale(UserDto actor, CreateInStoreSaleDto dto)
        {
            if (actor.EmployeeId == null)
                throw new ForbiddenException("Only employees can record an in-store sale");

            var employee = await _employeeRepo.GetEmployeeById(actor.EmployeeId.Value)
                ?? throw new ForbiddenException("Employee record not found");

            var branchId = dto.BranchId ?? employee.BranchId;
            await EnsureBranch(branchId);
            if (employee.BranchId != branchId)
                throw new ForbiddenException("You can only sell from your assigned branch");

            var customerId = string.IsNullOrWhiteSpace(dto.CustomerId) ? null : dto.CustomerId.Trim();
            if (customerId != null)
            {
                var customer = await _userRepo.GetUserForAccess(customerId);
                if (customer == null || customer.Role != UserRole.Customer)
                    throw new NotFoundException("Customer not found");
            }

            var order = new Order
            {
                CustomerId = customerId,
                BranchId = branchId,
                EmployeeId = employee.Id,
                ShippingAddress = string.IsNullOrWhiteSpace(dto.ShippingAddress) ? null : dto.ShippingAddress.Trim(),
                // The customer takes the goods with them
                Status = OrderStatus.Delivered
            };

            var lines = (dto.Items ?? []).Select(i => (i.ProductVariantId, i.Quantity)).ToList();
            await _unitOfWork.InTransaction(() => Place(order, lines));

            return _mapper.Map<OrderDto>(await Find(order.Id));
        }

        public async Task UpdateOrderStatus(int orderId, UpdateOrderStatusDto dto, int employeeBranchId)
        {
            var newStatus = EnumText.Parse<OrderStatus>(dto.Status, "order status");
            var order = await Find(orderId);

            if (order.BranchId != employeeBranchId)
                throw new ForbiddenException("You can only process orders for your assigned branch");

            if (!AllowedTransitions.TryGetValue(order.Status, out var validNext) || !validNext.Contains(newStatus))
                throw new ConflictException($"Cannot change order status from '{order.Status}' to '{newStatus}'");

            await _unitOfWork.InTransaction(async () =>
            {
                await ChangeStatus(order, newStatus);

                if (newStatus is OrderStatus.Cancelled or OrderStatus.Rejected)
                {
                    await RestoreStock(order);
                    await _paymentRepo.CancelPendingPayments(order.Id);
                }
            });
        }

        public async Task CancelCustomerOrder(int orderId, string customerId)
        {
            var order = await Find(orderId);

            if (order.CustomerId != customerId)
                throw new ForbiddenException("You can only cancel your own orders");

            if (order.Status != OrderStatus.Pending)
                throw new ConflictException("Only pending orders can be cancelled by the customer");

            await _unitOfWork.InTransaction(async () =>
            {
                await ChangeStatus(order, OrderStatus.Cancelled);

                if (await _paymentRepo.HasPaymentWithStatus(order.Id, PaymentStatus.Paid))
                    throw new ConflictException("This order is already paid. Ask the branch to cancel and refund it");

                await RestoreStock(order);
                await _paymentRepo.CancelPendingPayments(order.Id);
            });
        }

        // Takes the stock, prices the lines from the database and saves. Must run inside a transaction.
        private async Task Place(Order order, List<(int VariantId, int Quantity)> lines)
        {
            if (lines.Count == 0)
                throw new BadRequestException("An order needs at least one item");
            if (lines.Any(l => l.Quantity <= 0))
                throw new BadRequestException("Quantity must be greater than zero");

            // One line per variant, in a fixed order so that two orders cannot deadlock each other
            var wanted = lines
                .GroupBy(l => l.VariantId)
                .Select(g => (VariantId: g.Key, Quantity: g.Sum(l => (long)l.Quantity)))
                .OrderBy(l => l.VariantId)
                .ToList();

            if (wanted.Any(l => l.Quantity > BusinessLimits.MaxCartQuantity))
                throw new BadRequestException($"Quantity cannot be more than {BusinessLimits.MaxCartQuantity} per product");

            var variants = (await _variantRepo.GetVariantsByIds(wanted.Select(l => l.VariantId).ToList()))
                .ToDictionary(v => v.Id);

            foreach (var (variantId, total) in wanted)
            {
                if (!variants.TryGetValue(variantId, out var variant))
                    throw new NotFoundException($"Product variant {variantId} not found");

                if (!variant.Product!.IsActive)
                    throw new ConflictException($"'{variant.Product.Name}' is no longer sold");

                var quantity = (int)total;
                if (!await _stockRepo.TryDeductStock(variantId, order.BranchId, quantity))
                    throw new ConflictException($"Insufficient stock for '{variant.Product?.Name} ({variant.Color})' in the selected branch");

                order.OrderItems.Add(new OrderItem
                {
                    ProductVariantId = variantId,
                    Quantity = quantity,
                    UnitPrice = variant.Price
                });
            }

            order.OrderDate = DateTime.UtcNow;
            order.TotalAmount = order.OrderItems.Sum(i => i.UnitPrice * i.Quantity);
            await _orderRepo.CreateOrder(order);
        }

        // Called only after winning the status change, so stock comes back exactly once
        private async Task RestoreStock(Order order)
        {
            foreach (var item in order.OrderItems.OrderBy(i => i.ProductVariantId))
            {
                if (!await _stockRepo.TryAddStock(item.ProductVariantId, order.BranchId, item.Quantity, int.MaxValue))
                    throw new ConflictException($"Could not return '{item.ProductVariant?.Product?.Name}' to stock");
            }
        }

        // Fails if someone else changed the order after it was read
        private async Task ChangeStatus(Order order, OrderStatus newStatus)
        {
            if (!await _orderRepo.TryChangeStatus(order.Id, order.Status, newStatus))
                throw new ConflictException("This order was just changed by someone else. Refresh and try again");
        }

        private async Task<Order> Find(int id) =>
            await _orderRepo.GetOrderById(id) ?? throw new NotFoundException("Order not found");

        private async Task EnsureBranch(int branchId)
        {
            if (await _branchRepo.GetBranchById(branchId) == null)
                throw new NotFoundException("Branch not found");
        }
    }
}
