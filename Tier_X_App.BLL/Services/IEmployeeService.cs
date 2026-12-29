using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IEmployeeService
    {
        Task<EmployeeDto> GetEmployeeByUserId(string userId);
        Task<EmployeeDto> GetEmployee(int id, int managerBranchId);
        Task<List<EmployeeDto>> GetEmployeesByBranchId(int branchId);
        // Creates the very first Branch Manager, only while no employee account exists
        Task<EmployeeDto> BootstrapManager(BootstrapManagerDto dto);
        Task<EmployeeDto> CreateEmployee(CreateEmployeeDto dto, int branchId);
        Task UpdateDesignation(int employeeId, int managerBranchId, UpdateDesignationDto dto);
        Task DeleteEmployee(int employeeId, int managerBranchId);
    }
}
