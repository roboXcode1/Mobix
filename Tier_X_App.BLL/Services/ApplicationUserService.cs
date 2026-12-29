using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class ApplicationUserService : IApplicationUserService
    {
        private readonly IApplicationUserRepository _repo;
        private readonly IMapper _mapper;

        public ApplicationUserService(IApplicationUserRepository repo, IMapper mapper)
        {
            _repo = repo;
            _mapper = mapper;
        }

        public async Task<UserDto> GetUserById(string id)
        {
            var user = await _repo.GetUserById(id) ?? throw new NotFoundException("User not found");
            return _mapper.Map<UserDto>(user);
        }

        public async Task UpdateProfile(string userId, UpdateProfileDto dto)
        {
            var existing = await _repo.GetUserById(userId) ?? throw new NotFoundException("User not found");

            if (string.IsNullOrWhiteSpace(dto.Name))
                throw new BadRequestException("Name is required");

            existing.Name = dto.Name.Trim();
            existing.Phone = dto.Phone?.Trim();

            await _repo.UpdateUser(existing);
        }

        public async Task<UserDto?> GetActiveUser(string userId)
        {
            var user = await _repo.GetUserForAccess(userId);
            return user == null || (user.Role == UserRole.Employee && user.Employee == null)
                ? null
                : _mapper.Map<UserDto>(user);
        }
    }
}
