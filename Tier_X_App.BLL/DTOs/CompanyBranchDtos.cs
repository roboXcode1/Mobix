using System.ComponentModel.DataAnnotations;

namespace Tier_X_App.BLL.DTOs
{
    public class CompanyDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
    }

    public class CreateCompanyDto
    {
        [Required(ErrorMessage = "Company name is required")]
        [MaxLength(150, ErrorMessage = "Name cannot be longer than 150 characters")]
        public string Name { get; set; } = string.Empty;

        [Required(ErrorMessage = "Address is required")]
        [MaxLength(300, ErrorMessage = "Address cannot be longer than 300 characters")]
        public string Address { get; set; } = string.Empty;

        [Required(ErrorMessage = "Phone is required")]
        [MaxLength(30, ErrorMessage = "Phone cannot be longer than 30 characters")]
        public string Phone { get; set; } = string.Empty;

        [Required(ErrorMessage = "Email is required")]
        [EmailAddress(ErrorMessage = "Invalid email format")]
        [MaxLength(100, ErrorMessage = "Email cannot be longer than 100 characters")]
        public string Email { get; set; } = string.Empty;
    }

    public class UpdateCompanyDto : CreateCompanyDto
    {
    }

    public class BranchDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public string Phone { get; set; } = string.Empty;
        public int CompanyId { get; set; }
        public string? CompanyName { get; set; }
    }

    public class CreateBranchDto
    {
        [Required(ErrorMessage = "Branch name is required")]
        [MaxLength(150, ErrorMessage = "Name cannot be longer than 150 characters")]
        public string Name { get; set; } = string.Empty;

        [Required(ErrorMessage = "Address is required")]
        [MaxLength(300, ErrorMessage = "Address cannot be longer than 300 characters")]
        public string Address { get; set; } = string.Empty;

        [Required(ErrorMessage = "Phone is required")]
        [MaxLength(30, ErrorMessage = "Phone cannot be longer than 30 characters")]
        public string Phone { get; set; } = string.Empty;

        [Required]
        public int CompanyId { get; set; }
    }

    public class UpdateBranchDto : CreateBranchDto
    {
    }
}
