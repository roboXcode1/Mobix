using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface ICompanyService
    {
        Task<List<CompanyDto>> GetCompanies();
        Task<CompanyDto> GetCompanyById(int id);
        // Open to anyone until the first company exists, then Branch Managers only
        Task<CompanyDto> CreateCompany(CreateCompanyDto dto, UserDto? actor);
        Task UpdateCompany(int id, UpdateCompanyDto dto);
        Task DeleteCompany(int id);
    }
}
