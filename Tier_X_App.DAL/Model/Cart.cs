using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Tier_X_App.DAL.Model
{
    [Table("carts")]
    public class Cart
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(100)]
        public string CustomerId { get; set; } = string.Empty;

        public ApplicationUser? Customer { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public CartStatus Status { get; set; } = CartStatus.Active;

        public ICollection<CartItem> CartItems { get; set; } = new List<CartItem>();
    }
}
