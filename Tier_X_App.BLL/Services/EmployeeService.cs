using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class EmployeeService : IEmployeeService
    {
        private readonly IEmployeeRepository _repo;
        private readonly IApplicationUserRepository _userRepo;
        private readonly IBranchRepository _branchRepo;
        private readonly IRefundRequestRepository _refundRepo;
        private readonly IAuthService _authService;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;

        public EmployeeService(
            IEmployeeRepository repo,
            IApplicationUserRepository userRepo,
            IBranchRepository branchRepo,
            IRefundRequestRepository refundRepo,
            IAuthService authService,
            IUnitOfWork unitOfWork,
            IMapper mapper)
        {
            _repo = repo;
            _userRepo = userRepo;
            _branchRepo = branchRepo;
            _refundRepo = refundRepo;
            _authService = authService;
            _unitOfWork = unitOfWork;
            _mapper = mapper;
        }

        public async Task<EmployeeDto> GetEmployeeByUserId(string userId)
        {
            var employee = await _repo.GetEmployeeByUserId(userId)
                ?? throw new NotFoundException("Employee record not found");
            return _mapper.Map<EmployeeDto>(employee);
        }

        public async Task<EmployeeDto> GetEmployee(int id, int managerBranchId)
        {
            return _mapper.Map<EmployeeDto>(await FindInBranch(id, managerBranchId));
        }

        public async Task<List<EmployeeDto>> GetEmployeesByBranchId(int branchId)
        {
            return _mapper.Map<List<EmployeeDto>>(await _repo.GetEmployeesByBranchId(branchId));
        }

        public async Task<EmployeeDto> BootstrapManager(BootstrapManagerDto dto)
        {
            if (await _userRepo.AnyWithRole(UserRole.Employee))
                throw new ForbiddenException("Bootstrap disabled: employees already exist. Use Branch Manager login.");

            return await Create(dto.Name, dto.Email, dto.Password, dto.Phone, dto.BranchId, Access.BranchManager);
        }

        public Task<EmployeeDto> CreateEmployee(CreateEmployeeDto dto, int branchId)
        {
            return Create(dto.Name, dto.Email, dto.Password, dto.Phone, branchId, dto.Designation);
        }

        public async Task UpdateDesignation(int employeeId, int managerBranchId, UpdateDesignationDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Designation))
                throw new BadRequestException("Designation is required");

            var existing = await FindInBranch(employeeId, managerBranchId);

            if (IsManager(existing.Designation) && !IsManager(dto.Designation) && !await HasAnotherManager(existing))
                throw new ConflictException("This is the branch's only Branch Manager. Add another one first");

            existing.Designation = dto.Designation.Trim();
            await _repo.UpdateEmployee(existing);
        }

        public async Task DeleteEmployee(int employeeId, int managerBranchId)
        {
            var existing = await FindInBranch(employeeId, managerBranchId);

            if (IsManager(existing.Designation) && !await HasAnotherManager(existing))
                throw new ConflictException("This is the branch's only Branch Manager. Add another one first");

            await _unitOfWork.InTransaction(async () =>
            {
                await _refundRepo.ClearEmployee(existing.Id);
                // Their sales stay, with EmployeeId cleared by the database
                await _repo.DeleteEmployee(existing);
            });
        }

        private async Task<EmployeeDto> Create(string name, string email, string password, string? phone, int branchId, string designation)
        {
            if (string.IsNullOrWhiteSpace(name))
                throw new BadRequestException("Name is required");
            if (string.IsNullOrWhiteSpace(email))
                throw new BadRequestException("Email is required");
            if (string.IsNullOrWhiteSpace(password) || password.Length < 6)
                throw new BadRequestException("Password must be at least 6 characters long");
            if (string.IsNullOrWhiteSpace(designation))
                throw new BadRequestException("Designation is required");

            if (await _branchRepo.GetBranchById(branchId) == null)
                throw new NotFoundException("Branch not found");

            var existingUser = await _userRepo.GetUserByEmail(email.Trim().ToLower());
            var isFormerEmployee = existingUser != null && existingUser.Role == UserRole.Employee && existingUser.Employee == null;
            if (existingUser != null && !isFormerEmployee)
                throw new ConflictException("Email is already registered");

            // A returning employee gets their old account back with the new details
            var user = existingUser ?? new ApplicationUser { Id = Guid.NewGuid().ToString(), Email = email.Trim().ToLower() };
            user.Name = name.Trim();
            user.PasswordHash = _authService.HashPassword(password);
            user.Role = UserRole.Employee;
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

            return _mapper.Map<EmployeeDto>(await _repo.GetEmployeeById(employee.Id));
        }

        private async Task<Employee> FindInBranch(int id, int branchId)
        {
            var employee = await _repo.GetEmployeeById(id) ?? throw new NotFoundException("Employee not found");
            if (employee.BranchId != branchId)
                throw new ForbiddenException("You can only manage employees in your assigned branch");

            return employee;
        }

        private static bool IsManager(string designation) =>
            string.Equals(designation.Trim(), Access.BranchManager, StringComparison.OrdinalIgnoreCase);

        private async Task<bool> HasAnotherManager(Employee employee)
        {
            var colleagues = await _repo.GetEmployeesByBranchId(employee.BranchId);
            return colleagues.Any(e => e.Id != employee.Id && IsManager(e.Designation));
        }
    }
}
