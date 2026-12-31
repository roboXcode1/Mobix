using System.ComponentModel.DataAnnotations;

namespace Tier_X_App.BLL.DTOs
{
    public class RefundRequestDto
    {
        public int Id { get; set; }
        public int PaymentId { get; set; }
        public int OrderId { get; set; }
        public decimal Amount { get; set; }
        public string PaymentMethod { get; set; } = string.Empty;
        public int? RequestedByEmployeeId { get; set; }
        public string? RequestedByName { get; set; }
        public string Reason { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public int? ReviewedByEmployeeId { get; set; }
        public string? ReviewedByName { get; set; }
        public string? ReviewNote { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? ReviewedAt { get; set; }
    }

    public class CreateRefundRequestDto
    {
        [Required]
        public int PaymentId { get; set; }

        [Required(ErrorMessage = "Reason is required")]
        [MaxLength(500, ErrorMessage = "Reason cannot be longer than 500 characters")]
        public string Reason { get; set; } = string.Empty;
    }

    public class ReviewRefundRequestDto
    {
        // Required when rejecting
        [MaxLength(500, ErrorMessage = "Note cannot be longer than 500 characters")]
        public string? Note { get; set; }
    }
}
