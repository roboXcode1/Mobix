using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Tier_X_App.DAL.Model
{
    [Table("cart_items")]
    public class CartItem
    {
        [Key]
        public int Id { get; set; }

        public int CartId { get; set; }

        public Cart? Cart { get; set; }

        public int ProductVariantId { get; set; }

        public ProductVariant? ProductVariant { get; set; }

        public int Quantity { get; set; }
    }
}
