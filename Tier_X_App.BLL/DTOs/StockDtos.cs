using System.ComponentModel.DataAnnotations;

namespace Tier_X_App.BLL.DTOs
{
    public class StockDto
    {
        public int Id { get; set; }
        public int ProductVariantId { get; set; }
        public int ProductId { get; set; }
        public string? ProductName { get; set; }
        public string? ProductModel { get; set; }
        public string? SKU { get; set; }
        public string? Color { get; set; }
        public string? RAM { get; set; }
        public string? Storage { get; set; }
        public decimal Price { get; set; }
        public bool IsActive { get; set; }
        public int BranchId { get; set; }
        public string? BranchName { get; set; }
        public int Quantity { get; set; }
    }

    public class AddStockDto
    {
        [Required]
        public int ProductVariantId { get; set; }

        [Required]
        [Range(0, int.MaxValue, ErrorMessage = "Quantity cannot be negative")]
        public int Quantity { get; set; }
    }

    public class UpdateStockQuantityDto
    {
        [Required]
        [Range(0, int.MaxValue, ErrorMessage = "Quantity cannot be negative")]
        public int Quantity { get; set; }
    }
}
