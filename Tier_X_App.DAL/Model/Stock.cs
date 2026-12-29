using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Tier_X_App.DAL.Model
{
    [Table("stocks")]
    public class Stock
    {
        [Key]
        public int Id { get; set; }

        public int ProductVariantId { get; set; }

        public ProductVariant? ProductVariant { get; set; }

        public int BranchId { get; set; }

        public Branch? Branch { get; set; }

        public int Quantity { get; set; }
    }
}
