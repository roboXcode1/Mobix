using System.ComponentModel.DataAnnotations;

namespace Tier_X_App.BLL.DTOs
{
    public class BrandDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
    }

    public class CreateBrandDto
    {
        [Required(ErrorMessage = "Brand name is required")]
        [MaxLength(100, ErrorMessage = "Name cannot be longer than 100 characters")]
        public string Name { get; set; } = string.Empty;
    }

    public class UpdateBrandDto : CreateBrandDto
    {
    }

    public class CategoryDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
    }

    public class CreateCategoryDto
    {
        [Required(ErrorMessage = "Category name is required")]
        [MaxLength(100, ErrorMessage = "Name cannot be longer than 100 characters")]
        public string Name { get; set; } = string.Empty;
    }

    public class UpdateCategoryDto : CreateCategoryDto
    {
    }

    public class ProductDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Model { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? ImageUrl { get; set; }
        public int BrandId { get; set; }
        public string? BrandName { get; set; }
        public int CategoryId { get; set; }
        public string? CategoryName { get; set; }
        public decimal MinPrice { get; set; }
        public decimal MaxPrice { get; set; }
        public int TotalAvailableStock { get; set; }
        public bool IsAvailable { get; set; }
        public bool IsActive { get; set; }
        public List<ProductVariantDto> Variants { get; set; } = new();
    }

    public class UpdateProductDto
    {
        [Required(ErrorMessage = "Product name is required")]
        [MaxLength(150, ErrorMessage = "Name cannot be longer than 150 characters")]
        public string Name { get; set; } = string.Empty;

        [Required(ErrorMessage = "Product model is required")]
        [MaxLength(100, ErrorMessage = "Model cannot be longer than 100 characters")]
        public string Model { get; set; } = string.Empty;

        [MaxLength(1000, ErrorMessage = "Description cannot be longer than 1000 characters")]
        public string? Description { get; set; }

        [MaxLength(500, ErrorMessage = "ImageUrl cannot be longer than 500 characters")]
        public string? ImageUrl { get; set; }

        [Required]
        public int BrandId { get; set; }

        [Required]
        public int CategoryId { get; set; }
    }

    public class CreateProductDto : UpdateProductDto
    {
        [Required]
        [MinLength(1, ErrorMessage = "A product needs at least one variant")]
        public List<ProductVariantFieldsDto> Variants { get; set; } = new();
    }

    public class UpdateProductActiveDto
    {
        [Required(ErrorMessage = "IsActive is required")]
        public bool? IsActive { get; set; }
    }

    public class BranchStockDto
    {
        public int BranchId { get; set; }
        public string? BranchName { get; set; }
        public int Quantity { get; set; }
    }

    public class ProductVariantDto
    {
        public int Id { get; set; }
        public int ProductId { get; set; }
        public string? ProductName { get; set; }
        public string SKU { get; set; } = string.Empty;
        public string Color { get; set; } = string.Empty;
        public string? RAM { get; set; }
        public string? Storage { get; set; }
        public decimal Price { get; set; }
        public int TotalAvailableStock { get; set; }
        public List<BranchStockDto> Stocks { get; set; } = new();
    }

    public class ProductVariantFieldsDto
    {
        [Required(ErrorMessage = "SKU is required")]
        [MaxLength(64, ErrorMessage = "SKU cannot be longer than 64 characters")]
        public string SKU { get; set; } = string.Empty;

        [Required(ErrorMessage = "Color is required")]
        [MaxLength(50, ErrorMessage = "Color cannot be longer than 50 characters")]
        public string Color { get; set; } = string.Empty;

        [MaxLength(30, ErrorMessage = "RAM cannot be longer than 30 characters")]
        public string? RAM { get; set; }

        [MaxLength(30, ErrorMessage = "Storage cannot be longer than 30 characters")]
        public string? Storage { get; set; }

        [Range(0.01, double.MaxValue, ErrorMessage = "Price must be greater than zero")]
        public decimal Price { get; set; }
    }

    public class CreateProductVariantDto : ProductVariantFieldsDto
    {
        [Required]
        public int ProductId { get; set; }
    }

    public class UpdateProductVariantDto : ProductVariantFieldsDto
    {
    }
}
