using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Tier_X_App.DAL.Model
{
    [Table("order_items")]
    public class OrderItem
    {
        [Key]
        public int Id { get; set; }

        public int OrderId { get; set; }

        public Order? Order { get; set; }

        public int ProductVariantId { get; set; }

        public ProductVariant? ProductVariant { get; set; }

        public int Quantity { get; set; }

        public decimal UnitPrice { get; set; }
    }
}
