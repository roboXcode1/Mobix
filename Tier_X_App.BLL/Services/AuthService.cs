using System.Security.Cryptography;
using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class AuthService : IAuthService
    {
        private readonly IApplicationUserRepository _userRepo;
        private readonly IMapper _mapper;

        public AuthService(IApplicationUserRepository userRepo, IMapper mapper)
        {
            _userRepo = userRepo;
            _mapper = mapper;
        }

        public async Task<UserDto> RegisterCustomer(RegisterDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name))
                throw new BadRequestException("Name is required");
            if (string.IsNullOrWhiteSpace(dto.Email))
                throw new BadRequestException("Email is required");
            if (string.IsNullOrWhiteSpace(dto.Password) || dto.Password.Length < 6)
                throw new BadRequestException("Password must be at least 6 characters long");

            var email = dto.Email.Trim().ToLower();
            if (await _userRepo.GetUserByEmail(email) != null)
                throw new ConflictException("Email is already registered");

            var user = new ApplicationUser
            {
                Id = Guid.NewGuid().ToString(),
                Name = dto.Name.Trim(),
                Email = email,
                PasswordHash = HashPassword(dto.Password),
                Role = UserRole.Customer,
                Phone = dto.Phone?.Trim()
            };

            await _userRepo.CreateUser(user);
            return _mapper.Map<UserDto>(user);
        }

        public async Task<UserDto> Login(LoginDto dto)
        {
            var user = await _userRepo.GetUserByEmail(dto.Email.Trim().ToLower());

            // A removed employee keeps the user row but may no longer log in
            if (user == null
                || !VerifyPassword(dto.Password, user.PasswordHash)
                || (user.Role == UserRole.Employee && user.Employee == null))
            {
                throw new UnauthorizedException("Invalid email or password");
            }

            return _mapper.Map<UserDto>(user);
        }

        public async Task ChangePassword(string userId, ChangePasswordDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.NewPassword) || dto.NewPassword.Length < 6)
                throw new BadRequestException("New password must be at least 6 characters long");

            var user = await _userRepo.GetUserById(userId) ?? throw new NotFoundException("User not found");

            if (user.PasswordHash == null)
                throw new BadRequestException("Your account has no password yet. Set one first");

            // 400, not 401: the session is still valid
            if (!VerifyPassword(dto.CurrentPassword, user.PasswordHash))
                throw new BadRequestException("Current password is incorrect");

            user.PasswordHash = HashPassword(dto.NewPassword);
            await _userRepo.UpdateUser(user);
        }

        public async Task SetPassword(string userId, SetPasswordDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.NewPassword) || dto.NewPassword.Length < 6)
                throw new BadRequestException("New password must be at least 6 characters long");

            var user = await _userRepo.GetUserById(userId) ?? throw new NotFoundException("User not found");

            // Otherwise this would be a way around the current password check
            if (user.PasswordHash != null)
                throw new ConflictException("Your account already has a password. Change it instead");

            user.PasswordHash = HashPassword(dto.NewPassword);
            await _userRepo.UpdateUser(user);
        }

        public string HashPassword(string password)
        {
            byte[] salt = RandomNumberGenerator.GetBytes(16);
            byte[] hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100000, HashAlgorithmName.SHA256, 32);
            return $"{Convert.ToBase64String(salt)}:{Convert.ToBase64String(hash)}";
        }

        public bool VerifyPassword(string password, string? storedHash)
        {
            // The user only signs in with Google or GitHub
            if (string.IsNullOrEmpty(storedHash))
                return false;

            var parts = storedHash.Split(':');
            if (parts.Length != 2)
                return false;

            byte[] salt = Convert.FromBase64String(parts[0]);
            byte[] expectedHash = Convert.FromBase64String(parts[1]);
            byte[] actualHash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100000, HashAlgorithmName.SHA256, 32);

            return CryptographicOperations.FixedTimeEquals(actualHash, expectedHash);
        }
    }
}
