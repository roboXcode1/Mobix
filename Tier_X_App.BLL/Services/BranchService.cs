using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class BranchService : IBranchService
    {
        private readonly IBranchRepository _repo;
        private readonly ICompanyRepository _companyRepo;
        private readonly IMapper _mapper;

        public BranchService(IBranchRepository repo, ICompanyRepository companyRepo, IMapper mapper)
        {
            _repo = repo;
            _companyRepo = companyRepo;
            _mapper = mapper;
        }

        public async Task<List<BranchDto>> GetBranches()
        {
            return _mapper.Map<List<BranchDto>>(await _repo.GetBranches());
        }

        public async Task<BranchDto> GetBranchById(int id)
        {
            return _mapper.Map<BranchDto>(await Find(id));
        }

        public async Task<List<BranchDto>> GetBranchesByCompanyId(int companyId)
        {
            return _mapper.Map<List<BranchDto>>(await _repo.GetBranchesByCompanyId(companyId));
        }

        public async Task<BranchDto> CreateBranch(CreateBranchDto dto, UserDto? actor)
        {
            if ((await _repo.GetBranches()).Any())
                Access.RequireBranchManager(actor);

            await EnsureCompany(dto.CompanyId);

            var branch = new Branch { Name = dto.Name, Address = dto.Address, Phone = dto.Phone, CompanyId = dto.CompanyId };
            await _repo.CreateBranch(branch);
            return _mapper.Map<BranchDto>(branch);
        }

        public async Task UpdateBranch(int id, UpdateBranchDto dto)
        {
            var existing = await Find(id);
            await EnsureCompany(dto.CompanyId);

            existing.Name = dto.Name;
            existing.Address = dto.Address;
            existing.Phone = dto.Phone;
            existing.CompanyId = dto.CompanyId;

            await _repo.UpdateBranch(existing);
        }

        public async Task DeleteBranch(int id)
        {
            var existing = await Find(id);

            if (await _repo.IsInUse(id))
                throw new ConflictException("Cannot delete branch because it has employees, stock or orders");

            await _repo.DeleteBranch(existing);
        }

        private async Task<Branch> Find(int id) =>
            await _repo.GetBranchById(id) ?? throw new NotFoundException("Branch not found");

        private async Task EnsureCompany(int companyId)
        {
            if (await _companyRepo.GetCompanyById(companyId) == null)
                throw new NotFoundException("Company not found");
        }
    }
}
