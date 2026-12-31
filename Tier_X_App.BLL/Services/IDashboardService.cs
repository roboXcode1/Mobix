using Tier_X_App.BLL.DTOs;

namespace Tier_X_App.BLL.Services
{
    public interface IDashboardService
    {
        Task<CustomerDashboardDto> GetCustomerDashboard(string customerId);
        Task<EmployeeDashboardDto> GetEmployeeDashboard(int branchId);
        Task<SalesDashboardDto> GetSalesDashboard(UserDto employee);
        Task<BranchManagerDashboardDto> GetBranchManagerDashboard(int branchId);
    }
}
