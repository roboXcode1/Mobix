using Microsoft.EntityFrameworkCore;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public class CartRepository : ICartRepository
    {
        private readonly AppDbContext _context;

        public CartRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<Cart?> GetActiveCartByCustomerId(string customerId)
        {
            return await _context.Carts.AsNoTracking()
                .Include(c => c.CartItems)
                .ThenInclude(ci => ci.ProductVariant)
                .ThenInclude(v => v!.Product)
                .FirstOrDefaultAsync(c => c.CustomerId == customerId && c.Status == CartStatus.Active);
        }

        public async Task<bool> TryCreateCart(Cart cart)
        {
            await _context.Carts.AddAsync(cart);
            try
            {
                await _context.SaveChangesAsync();
                return true;
            }
            catch (DataConflictException)
            {
                _context.Entry(cart).State = EntityState.Detached;
                return false;
            }
        }

        public async Task<bool> TryLockActiveCart(int cartId)
        {
            return await _context.Carts
                .Where(c => c.Id == cartId && c.Status == CartStatus.Active)
                .ExecuteUpdateAsync(u => u.SetProperty(c => c.Status, CartStatus.Active)) == 1;
        }

        public async Task<bool> TryCompleteCart(int cartId)
        {
            return await _context.Carts
                .Where(c => c.Id == cartId && c.Status == CartStatus.Active)
                .ExecuteUpdateAsync(u => u.SetProperty(c => c.Status, CartStatus.Completed)) == 1;
        }
    }
}
