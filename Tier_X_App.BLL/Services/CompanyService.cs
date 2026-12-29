using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class CompanyService : ICompanyService
    {
        private readonly ICompanyRepository _repo;
        private readonly IMapper _mapper;

        public CompanyService(ICompanyRepository repo, IMapper mapper)
        {
            _repo = repo;
            _mapper = mapper;
        }

        public async Task<List<CompanyDto>> GetCompanies()
        {
            return _mapper.Map<List<CompanyDto>>(await _repo.GetCompanies());
        }

        public async Task<CompanyDto> GetCompanyById(int id)
        {
            return _mapper.Map<CompanyDto>(await Find(id));
        }

        public async Task<CompanyDto> CreateCompany(CreateCompanyDto dto, UserDto? actor)
        {
            if ((await _repo.GetCompanies()).Any())
                Access.RequireBranchManager(actor);

            var company = new Company { Name = dto.Name, Address = dto.Address, Phone = dto.Phone, Email = dto.Email };
            await _repo.CreateCompany(company);
            return _mapper.Map<CompanyDto>(company);
        }

        public async Task UpdateCompany(int id, UpdateCompanyDto dto)
        {
            var existing = await Find(id);

            existing.Name = dto.Name;
            existing.Address = dto.Address;
            existing.Phone = dto.Phone;
            existing.Email = dto.Email;

            await _repo.UpdateCompany(existing);
        }

        public async Task DeleteCompany(int id)
        {
            var existing = await Find(id);

            if (await _repo.HasBranches(id))
                throw new ConflictException("Cannot delete company because it still has branches");

            await _repo.DeleteCompany(existing);
        }

        private async Task<Company> Find(int id) =>
            await _repo.GetCompanyById(id) ?? throw new NotFoundException("Company not found");
    }
}
