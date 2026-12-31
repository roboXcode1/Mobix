using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Tier_X_App.DAL.Model
{
    // An employee's request to refund a payment, decided by a Branch Manager
    [Table("refund_requests")]
    public class RefundRequest
    {
        [Key]
        public int Id { get; set; }

        public int PaymentId { get; set; }

        public Payment? Payment { get; set; }

        // Null once the employee has been removed
        public int? RequestedByEmployeeId { get; set; }

        public Employee? RequestedByEmployee { get; set; }

        [Required]
        [MaxLength(500)]
        public string Reason { get; set; } = string.Empty;

        public RefundRequestStatus Status { get; set; } = RefundRequestStatus.Pending;

        public int? ReviewedByEmployeeId { get; set; }

        public Employee? ReviewedByEmployee { get; set; }

        [MaxLength(500)]
        public string? ReviewNote { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? ReviewedAt { get; set; }
    }
}
