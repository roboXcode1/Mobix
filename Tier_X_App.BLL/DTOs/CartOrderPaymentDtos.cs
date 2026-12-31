using System.ComponentModel.DataAnnotations;

namespace Tier_X_App.BLL.DTOs
{
    public class CartItemDto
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
        public decimal UnitPrice { get; set; }
        public int Quantity { get; set; }
        public decimal Subtotal { get; set; }
    }

    public class CartDto
    {
        public int Id { get; set; }
        public string CustomerId { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public string Status { get; set; } = string.Empty;
        public List<CartItemDto> Items { get; set; } = new();
        public decimal TotalAmount { get; set; }
    }

    public class AddCartItemDto
    {
        [Required]
        public int ProductVariantId { get; set; }

        [Required]
        [Range(1, int.MaxValue, ErrorMessage = "Quantity must be at least 1")]
        public int Quantity { get; set; }
    }

    public class UpdateCartItemDto
    {
        [Required]
        [Range(1, int.MaxValue, ErrorMessage = "Quantity must be at least 1")]
        public int Quantity { get; set; }
    }

    // Online order: the items come from the customer's cart
    public class CheckoutDto
    {
        [Required]
        public int BranchId { get; set; }

        [Required(ErrorMessage = "Shipping address is required")]
        [MaxLength(300, ErrorMessage = "ShippingAddress cannot be longer than 300 characters")]
        public string ShippingAddress { get; set; } = string.Empty;
    }

    public class CreateOrderLineDto
    {
        [Required]
        public int ProductVariantId { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "Quantity must be at least 1")]
        public int Quantity { get; set; }
    }

    public class CreateInStoreSaleDto
    {
        // Defaults to the employee's own branch
        public int? BranchId { get; set; }

        // Leave empty for a walk-in customer
        public string? CustomerId { get; set; }

        [MaxLength(300, ErrorMessage = "ShippingAddress cannot be longer than 300 characters")]
        public string? ShippingAddress { get; set; }

        [MaxLength(100, ErrorMessage = "CustomerName cannot be longer than 100 characters")]
        public string? CustomerName { get; set; }

        [MaxLength(30, ErrorMessage = "CustomerPhone cannot be longer than 30 characters")]
        public string? CustomerPhone { get; set; }

        // When given, the full payment is saved together with the sale
        public string? PaymentMethod { get; set; }

        [MaxLength(100, ErrorMessage = "TransactionId cannot be longer than 100 characters")]
        public string? TransactionId { get; set; }

        // The total the employee agreed with the customer. The sale is refused if prices have changed since.
        public decimal? ExpectedTotal { get; set; }

        [Required]
        [MinLength(1, ErrorMessage = "An order needs at least one item")]
        public List<CreateOrderLineDto> Items { get; set; } = new();
    }

    public class OrderItemDto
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
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal Subtotal { get; set; }
    }

    public class PaymentDto
    {
        public int Id { get; set; }
        public int OrderId { get; set; }
        public decimal Amount { get; set; }
        public string PaymentMethod { get; set; } = string.Empty;
        public string? TransactionId { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime? PaidAt { get; set; }
    }

    public class OrderDto
    {
        public int Id { get; set; }
        public string? CustomerId { get; set; }
        public string? CustomerName { get; set; }
        public string? CustomerPhone { get; set; }
        public int BranchId { get; set; }
        public string? BranchName { get; set; }
        public int? EmployeeId { get; set; }
        public string? EmployeeName { get; set; }
        // The employee's name, "Online" or "Not recorded"
        public string SoldBy { get; set; } = string.Empty;
        public DateTime OrderDate { get; set; }
        public decimal TotalAmount { get; set; }
        public string Status { get; set; } = string.Empty;
        public string? ShippingAddress { get; set; }
        public List<OrderItemDto> OrderItems { get; set; } = new();
        public List<PaymentDto> Payments { get; set; } = new();
    }

    // One employee's in-store sales in a period
    public class MySalesDto
    {
        public int OrderCount { get; set; }
        // Without refunded payments
        public decimal TotalSales { get; set; }
        public List<OrderDto> Orders { get; set; } = new();
    }

    public class UpdateOrderStatusDto
    {
        [Required(ErrorMessage = "Status is required")]
        public string Status { get; set; } = string.Empty;
    }

    public class CreatePaymentDto
    {
        [Required]
        public int OrderId { get; set; }

        [Required(ErrorMessage = "Payment method is required")]
        public string PaymentMethod { get; set; } = string.Empty;

        [MaxLength(100, ErrorMessage = "TransactionId cannot be longer than 100 characters")]
        public string? TransactionId { get; set; }

        // Defaults to what is still unpaid on the order
        public decimal? Amount { get; set; }
    }

    public class UpdatePaymentStatusDto
    {
        [Required(ErrorMessage = "Status is required")]
        public string Status { get; set; } = string.Empty;
    }
}
