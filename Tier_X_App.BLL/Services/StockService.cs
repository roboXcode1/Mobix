using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class StockService : IStockService
    {
        private readonly IStockRepository _repo;
        private readonly IProductVariantRepository _variantRepo;
        private readonly IBranchRepository _branchRepo;
        private readonly IMapper _mapper;

        public StockService(
            IStockRepository repo,
            IProductVariantRepository variantRepo,
            IBranchRepository branchRepo,
            IMapper mapper)
        {
            _repo = repo;
            _variantRepo = variantRepo;
            _branchRepo = branchRepo;
            _mapper = mapper;
        }

        public async Task<List<StockDto>> GetStocksByBranchId(int branchId)
        {
            return _mapper.Map<List<StockDto>>(await _repo.GetStocksByBranchId(branchId));
        }

        public async Task<List<StockDto>> GetStocksByProductId(int productId, bool includeInactive)
        {
            return _mapper.Map<List<StockDto>>((await _repo.GetStocksByProductId(productId)).Where(s => includeInactive || s.ProductVariant!.Product!.IsActive));
        }

        public async Task<List<StockDto>> GetLowStocksByBranchId(int branchId, int threshold = 5)
        {
            return _mapper.Map<List<StockDto>>(await _repo.GetLowStocksByBranchId(branchId, threshold));
        }

        public async Task<StockDto> AddOrCreateStock(int branchId, AddStockDto dto)
        {
            CheckQuantity(dto.Quantity);

            if (await _variantRepo.GetVariantById(dto.ProductVariantId) == null)
                throw new NotFoundException("Product variant not found");
            if (await _branchRepo.GetBranchById(branchId) == null)
                throw new NotFoundException("Branch not found");

            var existing = await _repo.GetStockByVariantAndBranch(dto.ProductVariantId, branchId);
            if (existing != null)
            {
                if (!await _repo.TryAddStock(dto.ProductVariantId, branchId, dto.Quantity, BusinessLimits.MaxStockQuantity))
                    throw new BadRequestException($"Stock cannot be more than {BusinessLimits.MaxStockQuantity}");

                await _repo.Reload(existing);
                return _mapper.Map<StockDto>(existing);
            }

            var stock = new Stock { ProductVariantId = dto.ProductVariantId, BranchId = branchId, Quantity = dto.Quantity };
            await _repo.CreateStock(stock);
            return _mapper.Map<StockDto>(await _repo.GetStockById(stock.Id));
        }

        public async Task UpdateStockQuantity(int stockId, int branchId, UpdateStockQuantityDto dto)
        {
            CheckQuantity(dto.Quantity);

            var existing = await _repo.GetStockById(stockId) ?? throw new NotFoundException("Stock record not found");

            if (existing.BranchId != branchId)
                throw new ForbiddenException("You can only manage stock for your assigned branch");

            existing.Quantity = dto.Quantity;
            await _repo.UpdateStock(existing);
        }

        private static void CheckQuantity(int quantity)
        {
            if (quantity < 0)
                throw new BadRequestException("Stock quantity cannot be negative");
            if (quantity > BusinessLimits.MaxStockQuantity)
                throw new BadRequestException($"Stock cannot be more than {BusinessLimits.MaxStockQuantity}");
        }
    }
}
