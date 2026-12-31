using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Tier_X_App.DAL.Model
{
    [Table("orders")]
    public class Order
    {
        [Key]
        public int Id { get; set; }

        // Null for a walk-in in-store sale
        [MaxLength(100)]
        public string? CustomerId { get; set; }

        public ApplicationUser? Customer { get; set; }

        // Optional details of a walk-in customer without an account
        [MaxLength(100)]
        public string? WalkInName { get; set; }

        [MaxLength(30)]
        public string? WalkInPhone { get; set; }

        public int BranchId { get; set; }

        public Branch? Branch { get; set; }

        // Set only for in-store sales
        public int? EmployeeId { get; set; }

        public Employee? Employee { get; set; }

        public DateTime OrderDate { get; set; } = DateTime.UtcNow;

        public decimal TotalAmount { get; set; }

        public OrderStatus Status { get; set; } = OrderStatus.Pending;

        [MaxLength(300)]
        public string? ShippingAddress { get; set; }

        public ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
        public ICollection<Payment> Payments { get; set; } = new List<Payment>();
    }
}
