using System.ComponentModel.DataAnnotations;

namespace Tier_X_App.BLL.DTOs
{
    public class EmployeeDto
    {
        public int Id { get; set; }
        public string UserId { get; set; } = string.Empty;
        public string? Name { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public int BranchId { get; set; }
        public string? BranchName { get; set; }
        public string Designation { get; set; } = string.Empty;
    }

    public class CreateEmployeeDto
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

        [Required(ErrorMessage = "Designation is required")]
        [MaxLength(50, ErrorMessage = "Designation cannot be longer than 50 characters")]
        public string Designation { get; set; } = "Sales Employee";
    }

    public class BootstrapManagerDto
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

        [Required]
        public int BranchId { get; set; }
    }

    public class UpdateDesignationDto
    {
        [Required(ErrorMessage = "Designation is required")]
        [MaxLength(50, ErrorMessage = "Designation cannot be longer than 50 characters")]
        public string Designation { get; set; } = string.Empty;
    }
}
