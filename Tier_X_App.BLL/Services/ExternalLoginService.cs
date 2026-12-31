using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;
using Tier_X_App.DAL.Repositories;

namespace Tier_X_App.BLL.Services
{
    public class ExternalLoginService : IExternalLoginService
    {
        private const int MaxNameOrEmail = 100;

        private readonly IExternalLoginRepository _loginRepo;
        private readonly IApplicationUserRepository _userRepo;
        private readonly IMapper _mapper;

        public ExternalLoginService(IExternalLoginRepository loginRepo, IApplicationUserRepository userRepo, IMapper mapper)
        {
            _loginRepo = loginRepo;
            _userRepo = userRepo;
            _mapper = mapper;
        }

        public async Task<UserDto> SignIn(ExternalIdentityDto identity)
        {
            var email = VerifiedEmail(identity);

            var login = await _loginRepo.GetLogin(identity.Provider, identity.ProviderUserId);
            if (login != null)
            {
                // A removed employee keeps the user row but may no longer log in
                if (login.User!.Role == UserRole.Employee && login.User.Employee == null)
                    throw new ExternalLoginException(ExternalLoginException.AccountDisabled);

                return _mapper.Map<UserDto>(login.User);
            }

            // Registration does not check who owns an email, so linking by email alone would let
            // someone who registered another person's address share that person's account.
            if (await _userRepo.GetUserByEmail(email) != null)
                throw new ExternalLoginException(ExternalLoginException.EmailInUse);

            // Saved with its login in one go. Always a customer: staff are only added by a Branch Manager.
            var user = new ApplicationUser
            {
                Id = Guid.NewGuid().ToString(),
                Name = NameFor(identity, email),
                Email = email,
                PasswordHash = null,
                Role = UserRole.Customer,
                ExternalLogins = { new ExternalLogin { Provider = identity.Provider, ProviderUserId = identity.ProviderUserId } }
            };

            await _userRepo.CreateUser(user);
            return _mapper.Map<UserDto>(user);
        }

        public async Task Link(string userId, ExternalIdentityDto identity)
        {
            VerifiedEmail(identity);

            var existing = await _loginRepo.GetLogin(identity.Provider, identity.ProviderUserId);
            if (existing != null)
            {
                if (existing.UserId == userId)
                    return;

                throw new ExternalLoginException(ExternalLoginException.LinkedToOther);
            }

            if ((await _loginRepo.GetLoginsByUserId(userId)).Any(l => l.Provider == identity.Provider))
                throw new ExternalLoginException(ExternalLoginException.AlreadyLinked);

            await _loginRepo.CreateLogin(new ExternalLogin
            {
                UserId = userId,
                Provider = identity.Provider,
                ProviderUserId = identity.ProviderUserId
            });
        }

        public async Task Unlink(string userId, string provider, IReadOnlyCollection<string> configured)
        {
            var user = await _userRepo.GetUserById(userId) ?? throw new NotFoundException("User not found");
            var logins = await _loginRepo.GetLoginsByUserId(userId);
            var login = logins.FirstOrDefault(l => l.Provider == provider)
                ?? throw new NotFoundException("This provider is not linked to your account");

            // A provider without keys on this server cannot be used to sign in
            if (user.PasswordHash == null && !logins.Any(l => l != login && configured.Contains(l.Provider)))
                throw new ConflictException("This is your only way to sign in. Set a password first");

            await _loginRepo.DeleteLogin(login);
        }

        public async Task<SignInMethodsDto> GetSignInMethods(string userId, IReadOnlyCollection<string> configured)
        {
            var user = await _userRepo.GetUserById(userId) ?? throw new NotFoundException("User not found");
            var logins = await _loginRepo.GetLoginsByUserId(userId);

            return new SignInMethodsDto
            {
                HasPassword = user.PasswordHash != null,
                Providers = ExternalProviders.All.Select(p => new ExternalProviderDto
                {
                    Provider = p,
                    Configured = configured.Contains(p),
                    Linked = logins.Any(l => l.Provider == p)
                }).ToList()
            };
        }

        private static string VerifiedEmail(ExternalIdentityDto identity)
        {
            var email = identity.VerifiedEmail?.Trim().ToLower();
            if (string.IsNullOrEmpty(email))
                throw new ExternalLoginException(ExternalLoginException.NoVerifiedEmail);
            if (email.Length > MaxNameOrEmail)
                throw new ExternalLoginException(ExternalLoginException.Failed);

            return email;
        }

        private static string NameFor(ExternalIdentityDto identity, string email)
        {
            var name = string.IsNullOrWhiteSpace(identity.Name) ? email.Split('@')[0] : identity.Name.Trim();
            return name.Length > MaxNameOrEmail ? name[..MaxNameOrEmail] : name;
        }
    }
}
