using System.ComponentModel.DataAnnotations;

namespace Tier_X_App.BLL.DTOs
{
    public class RegisterDto
    {
        [Required(ErrorMessage = "Name is required")]
        [MaxLength(100, ErrorMessage = "Name cannot be longer than 100 characters")]
        public string Name { get; set; } = string.Empty;

        [Required(ErrorMessage = "Email is required")]
        [EmailAddress(ErrorMessage = "Invalid email format")]
        [MaxLength(100, ErrorMessage = "Email cannot be longer than 100 characters")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Password is required")]
        [MinLength(6, ErrorMessage = "Password must be at least 6 characters long")]
        public string Password { get; set; } = string.Empty;

        [MaxLength(30, ErrorMessage = "Phone cannot be longer than 30 characters")]
        public string? Phone { get; set; }
    }

    public class LoginDto
    {
        [Required(ErrorMessage = "Email is required")]
        [EmailAddress(ErrorMessage = "Invalid email format")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Password is required")]
        public string Password { get; set; } = string.Empty;
    }

    public class UpdateProfileDto
    {
        [Required(ErrorMessage = "Name is required")]
        [MaxLength(100, ErrorMessage = "Name cannot be longer than 100 characters")]
        public string Name { get; set; } = string.Empty;

        [MaxLength(30, ErrorMessage = "Phone cannot be longer than 30 characters")]
        public string? Phone { get; set; }
    }

    public class ChangePasswordDto
    {
        [Required(ErrorMessage = "Current password is required")]
        public string CurrentPassword { get; set; } = string.Empty;

        [Required(ErrorMessage = "New password is required")]
        [MinLength(6, ErrorMessage = "New password must be at least 6 characters long")]
        public string NewPassword { get; set; } = string.Empty;
    }

    // For a user who signed up with Google or GitHub and has no password yet
    public class SetPasswordDto
    {
        [Required(ErrorMessage = "New password is required")]
        [MinLength(6, ErrorMessage = "New password must be at least 6 characters long")]
        public string NewPassword { get; set; } = string.Empty;
    }

    // What Google or GitHub said about the person signing in
    public class ExternalIdentityDto
    {
        public string Provider { get; set; } = string.Empty;
        public string ProviderUserId { get; set; } = string.Empty;
        // Null when the provider has not verified an email
        public string? VerifiedEmail { get; set; }
        public string? Name { get; set; }
    }

    public class SignInMethodsDto
    {
        public bool HasPassword { get; set; }
        public List<ExternalProviderDto> Providers { get; set; } = new();
    }

    public class ExternalProviderDto
    {
        public string Provider { get; set; } = string.Empty;
        public bool Configured { get; set; }
        public bool Linked { get; set; }
    }

    public class UserDto
    {
        public string Id { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public int? EmployeeId { get; set; }
        public int? BranchId { get; set; }
        public string? Designation { get; set; }
    }
}
