using Microsoft.EntityFrameworkCore;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.Repositories
{
    public class BrandRepository : IBrandRepository
    {
        private readonly AppDbContext _context;

        public BrandRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Brand>> GetBrands()
        {
            return await _context.Brands.ToListAsync();
        }

        public async Task<Brand?> GetBrandById(int id)
        {
            return await _context.Brands.FirstOrDefaultAsync(b => b.Id == id);
        }

        public async Task<Brand?> GetBrandByName(string name)
        {
            return await _context.Brands.FirstOrDefaultAsync(b => b.Name.ToLower() == name.ToLower());
        }

        public async Task<IEnumerable<Brand>> SearchBrands(string keyword)
        {
            return await _context.Brands
                .Where(b => b.Name.ToLower().Contains(keyword.ToLower()))
                .ToListAsync();
        }

        public async Task<bool> HasProducts(int brandId)
        {
            return await _context.Products.AnyAsync(p => p.BrandId == brandId);
        }

        public async Task CreateBrand(Brand brand)
        {
            await _context.Brands.AddAsync(brand);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateBrand(Brand brand)
        {
            // Already tracked: saves only the changed columns
            await _context.SaveChangesAsync();
        }

        public async Task DeleteBrand(Brand brand)
        {
            _context.Brands.Remove(brand);
            await _context.SaveChangesAsync();
        }
    }
}
