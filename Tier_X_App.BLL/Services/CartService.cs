using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class CartService : ICartService
    {
        private const string CheckedOut = "Your cart has just been checked out. Refresh and try again";

        private readonly ICartRepository _cartRepo;
        private readonly ICartItemRepository _cartItemRepo;
        private readonly IProductVariantRepository _variantRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;

        public CartService(
            ICartRepository cartRepo,
            ICartItemRepository cartItemRepo,
            IProductVariantRepository variantRepo,
            IUnitOfWork unitOfWork,
            IMapper mapper)
        {
            _cartRepo = cartRepo;
            _cartItemRepo = cartItemRepo;
            _variantRepo = variantRepo;
            _unitOfWork = unitOfWork;
            _mapper = mapper;
        }

        public async Task<CartDto> GetCart(string customerId)
        {
            return _mapper.Map<CartDto>(await GetOrCreateActiveCart(customerId));
        }

        public async Task<CartDto> AddItem(string customerId, AddCartItemDto dto)
        {
            CheckQuantity(dto.Quantity);

            var variant = await _variantRepo.GetVariantById(dto.ProductVariantId)
                ?? throw new NotFoundException("Product variant not found");
            if (!variant.Product!.IsActive)
                throw new ConflictException($"'{variant.Product.Name}' is no longer sold");

            var cart = await GetOrCreateActiveCart(customerId);

            // The lock makes simultaneous changes to one cart wait for each other
            await InCart(cart.Id, async () =>
            {
                var item = await _cartItemRepo.GetCartItemByCartAndVariant(cart.Id, dto.ProductVariantId);
                if (item == null)
                {
                    await _cartItemRepo.CreateCartItem(new CartItem
                    {
                        CartId = cart.Id,
                        ProductVariantId = dto.ProductVariantId,
                        Quantity = dto.Quantity
                    });
                    return;
                }

                if (item.Quantity > BusinessLimits.MaxCartQuantity - dto.Quantity)
                    throw new BadRequestException($"You cannot have more than {BusinessLimits.MaxCartQuantity} of one product in the cart");

                item.Quantity += dto.Quantity;
                await _cartItemRepo.UpdateCartItem(item);
            });

            return await GetCart(customerId);
        }

        public async Task UpdateItemQuantity(string customerId, int cartItemId, UpdateCartItemDto dto)
        {
            CheckQuantity(dto.Quantity);
            var item = await FindOwnItem(customerId, cartItemId);

            await InCart(item.CartId, async () =>
            {
                item.Quantity = dto.Quantity;
                await _cartItemRepo.UpdateCartItem(item);
            });
        }

        public async Task RemoveItem(string customerId, int cartItemId)
        {
            var item = await FindOwnItem(customerId, cartItemId);
            await InCart(item.CartId, () => _cartItemRepo.DeleteCartItem(item));
        }

        public async Task ClearCart(string customerId)
        {
            var cart = await _cartRepo.GetActiveCartByCustomerId(customerId);
            if (cart != null)
            {
                await InCart(cart.Id, () => _cartItemRepo.ClearCartItems(cart.Id));
            }
        }

        private async Task<Cart> GetOrCreateActiveCart(string customerId)
        {
            var cart = await _cartRepo.GetActiveCartByCustomerId(customerId);
            if (cart != null)
                return cart;

            // If two first requests race, the unique index lets one through and both read it
            await _cartRepo.TryCreateCart(new Cart { CustomerId = customerId });
            return await _cartRepo.GetActiveCartByCustomerId(customerId)
                ?? throw new ConflictException("Could not open a cart. Try again");
        }

        private Task InCart(int cartId, Func<Task> work)
        {
            return _unitOfWork.InTransaction(async () =>
            {
                if (!await _cartRepo.TryLockActiveCart(cartId))
                    throw new ConflictException(CheckedOut);

                await work();
            });
        }

        private async Task<CartItem> FindOwnItem(string customerId, int cartItemId)
        {
            var item = await _cartItemRepo.GetCartItemById(cartItemId);
            if (item?.Cart == null)
                throw new NotFoundException("Cart item not found");

            if (item.Cart.CustomerId != customerId)
                throw new ForbiddenException("You can only modify your own cart");

            // Items of completed carts are history
            if (item.Cart.Status != CartStatus.Active)
                throw new NotFoundException("Cart item not found");

            return item;
        }

        private static void CheckQuantity(int quantity)
        {
            if (quantity <= 0)
                throw new BadRequestException("Quantity must be greater than zero");
            if (quantity > BusinessLimits.MaxCartQuantity)
                throw new BadRequestException($"Quantity cannot be more than {BusinessLimits.MaxCartQuantity}");
        }
    }
}
