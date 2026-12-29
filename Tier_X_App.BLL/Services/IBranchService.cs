using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IBranchService
    {
        Task<List<BranchDto>> GetBranches();
        Task<BranchDto> GetBranchById(int id);
        Task<List<BranchDto>> GetBranchesByCompanyId(int companyId);
        // Open to anyone until the first branch exists, then Branch Managers only
        Task<BranchDto> CreateBranch(CreateBranchDto dto, UserDto? actor);
        Task UpdateBranch(int id, UpdateBranchDto dto);
        Task DeleteBranch(int id);
    }
}
