using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class EmployeeService : IEmployeeService
    {
        private readonly IEmployeeRepository _repo;
        private readonly IApplicationUserRepository _userRepo;
        private readonly IBranchRepository _branchRepo;
        private readonly IAuthService _authService;
        private readonly IUnitOfWork _unitOfWork;

        public EmployeeService(
            IEmployeeRepository repo,
            IApplicationUserRepository userRepo,
            IBranchRepository branchRepo,
            IAuthService authService,
            IUnitOfWork unitOfWork)
        {
            _repo = repo;
            _userRepo = userRepo;
            _branchRepo = branchRepo;
            _authService = authService;
            _unitOfWork = unitOfWork;
        }

        public async Task<IEnumerable<Employee>> GetEmployees()
        {
            return await _repo.GetEmployees();
        }

        public async Task<Employee?> GetEmployeeById(int id)
        {
            return await _repo.GetEmployeeById(id);
        }

        public async Task<Employee?> GetEmployeeByUserId(string userId)
        {
            return await _repo.GetEmployeeByUserId(userId);
        }

        public async Task<IEnumerable<Employee>> GetEmployeesByBranchId(int branchId)
        {
            return await _repo.GetEmployeesByBranchId(branchId);
        }

        public async Task<Employee> CreateEmployee(string name, string email, string password, string? phone, int branchId, string designation)
        {
            if (string.IsNullOrWhiteSpace(name))
                throw new ArgumentException("Name is required");
            if (string.IsNullOrWhiteSpace(email))
                throw new ArgumentException("Email is required");
            if (string.IsNullOrWhiteSpace(password) || password.Length < 6)
                throw new ArgumentException("Password must be at least 6 characters long");
            if (string.IsNullOrWhiteSpace(designation))
                throw new ArgumentException("Designation is required");

            var branch = await _branchRepo.GetBranchById(branchId);
            if (branch == null)
                throw new KeyNotFoundException("Branch not found");

            var existingUser = await _userRepo.GetUserByEmail(email.Trim().ToLower());
            var isFormerEmployee = existingUser != null && existingUser.Role == "Employee" && existingUser.Employee == null;
            if (existingUser != null && !isFormerEmployee)
                throw new InvalidOperationException("Email is already registered");

            // A returning employee gets their old account back with the new details
            var user = existingUser ?? new ApplicationUser { Id = Guid.NewGuid().ToString(), Email = email.Trim().ToLower() };
            user.Name = name.Trim();
            user.PasswordHash = _authService.HashPassword(password);
            user.Role = "Employee";
            user.Phone = phone?.Trim();

            var employee = new Employee
            {
                UserId = user.Id,
                BranchId = branchId,
                Designation = designation.Trim()
            };

            await _unitOfWork.InTransaction(async () =>
            {
                if (isFormerEmployee)
                    await _userRepo.UpdateUser(user);
                else
                    await _userRepo.CreateUser(user);

                await _repo.CreateEmployee(employee);
            });

            return employee;
        }

        public async Task UpdateEmployeeDesignation(int employeeId, int managerBranchId, string newDesignation)
        {
            if (string.IsNullOrWhiteSpace(newDesignation))
                throw new ArgumentException("Designation is required");

            var existing = await _repo.GetEmployeeById(employeeId);
            if (existing == null)
                throw new KeyNotFoundException("Employee not found");

            if (existing.BranchId != managerBranchId)
                throw new UnauthorizedAccessException("You can only manage employees in your assigned branch");

            if (IsManager(existing.Designation) && !IsManager(newDesignation) && !await HasAnotherManager(existing))
                throw new InvalidOperationException("This is the branch's only Branch Manager. Add another one first");

            existing.Designation = newDesignation.Trim();
            await _repo.UpdateEmployee(existing);
        }

        public async Task DeleteEmployee(int employeeId, int managerBranchId)
        {
            var existing = await _repo.GetEmployeeById(employeeId);
            if (existing == null)
                throw new KeyNotFoundException("Employee not found");

            if (existing.BranchId != managerBranchId)
                throw new UnauthorizedAccessException("You can only manage employees in your assigned branch");

            if (IsManager(existing.Designation) && !await HasAnotherManager(existing))
                throw new InvalidOperationException("This is the branch's only Branch Manager. Add another one first");

            await _repo.DeleteEmployee(existing);
        }

        public async Task<bool> CanBootstrap()
        {
            return !await _userRepo.AnyWithRole("Employee");
        }

        private static bool IsManager(string designation)
        {
            return string.Equals(designation.Trim(), "Branch Manager", StringComparison.OrdinalIgnoreCase);
        }

        private async Task<bool> HasAnotherManager(Employee employee)
        {
            var colleagues = await _repo.GetEmployeesByBranchId(employee.BranchId);
            return colleagues.Any(e => e.Id != employee.Id && IsManager(e.Designation));
        }
    }
}
