using AutoMapper;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.BLL.Mapping
{
    public class MobixProfile : Profile
    {
        public MobixProfile()
        {
            // User
            CreateMap<ApplicationUser, UserDto>()
                .ForMember(d => d.EmployeeId, o => o.MapFrom(s => s.Employee != null ? (int?)s.Employee.Id : null))
                .ForMember(d => d.BranchId, o => o.MapFrom(s => s.Employee != null ? (int?)s.Employee.BranchId : null))
                .ForMember(d => d.Designation, o => o.MapFrom(s => s.Employee != null ? s.Employee.Designation : null));

            // Company & Branch
            CreateMap<Company, CompanyDto>();
            CreateMap<Branch, BranchDto>()
                .ForMember(d => d.CompanyName, o => o.MapFrom(s => s.Company != null ? s.Company.Name : null));

            // Employee
            CreateMap<Employee, EmployeeDto>()
                .ForMember(d => d.Name, o => o.MapFrom(s => s.User != null ? s.User.Name : null))
                .ForMember(d => d.Email, o => o.MapFrom(s => s.User != null ? s.User.Email : null))
                .ForMember(d => d.Phone, o => o.MapFrom(s => s.User != null ? s.User.Phone : null))
                .ForMember(d => d.BranchName, o => o.MapFrom(s => s.Branch != null ? s.Branch.Name : null));

            // Catalog
            CreateMap<Brand, BrandDto>();
            CreateMap<Category, CategoryDto>();

            CreateMap<Stock, BranchStockDto>()
                .ForMember(d => d.BranchName, o => o.MapFrom(s => s.Branch != null ? s.Branch.Name : null));

            CreateMap<ProductVariant, ProductVariantDto>()
                .ForMember(d => d.ProductName, o => o.MapFrom(s => s.Product != null ? s.Product.Name : null))
                .ForMember(d => d.TotalAvailableStock, o => o.MapFrom(s => s.Stocks.Sum(st => st.Quantity)))
                .ForMember(d => d.Stocks, o => o.MapFrom(s => s.Stocks.OrderBy(st => st.BranchId)));

            CreateMap<Product, ProductDto>()
                .ForMember(d => d.BrandName, o => o.MapFrom(s => s.Brand != null ? s.Brand.Name : null))
                .ForMember(d => d.CategoryName, o => o.MapFrom(s => s.Category != null ? s.Category.Name : null))
                .ForMember(d => d.Variants, o => o.MapFrom(s => s.Variants.OrderBy(v => v.Price).ThenBy(v => v.Id)))
                .ForMember(d => d.MinPrice, o => o.MapFrom(s => s.Variants.Any() ? s.Variants.Min(v => v.Price) : 0m))
                .ForMember(d => d.MaxPrice, o => o.MapFrom(s => s.Variants.Any() ? s.Variants.Max(v => v.Price) : 0m))
                .ForMember(d => d.TotalAvailableStock, o => o.MapFrom(s => s.Variants.SelectMany(v => v.Stocks).Sum(st => st.Quantity)))
                .ForMember(d => d.IsAvailable, o => o.MapFrom(s => s.Variants.SelectMany(v => v.Stocks).Any(st => st.Quantity > 0)));

            // Stock
            CreateMap<Stock, StockDto>()
                .ForMember(d => d.ProductId, o => o.MapFrom(s => s.ProductVariant!.ProductId))
                .ForMember(d => d.ProductName, o => o.MapFrom(s => s.ProductVariant!.Product!.Name))
                .ForMember(d => d.ProductModel, o => o.MapFrom(s => s.ProductVariant!.Product!.Model))
                .ForMember(d => d.SKU, o => o.MapFrom(s => s.ProductVariant!.SKU))
                .ForMember(d => d.Color, o => o.MapFrom(s => s.ProductVariant!.Color))
                .ForMember(d => d.RAM, o => o.MapFrom(s => s.ProductVariant!.RAM))
                .ForMember(d => d.Storage, o => o.MapFrom(s => s.ProductVariant!.Storage))
                .ForMember(d => d.Price, o => o.MapFrom(s => s.ProductVariant!.Price))
                .ForMember(d => d.IsActive, o => o.MapFrom(s => s.ProductVariant!.Product!.IsActive))
                .ForMember(d => d.BranchName, o => o.MapFrom(s => s.Branch != null ? s.Branch.Name : null));

            // Cart: shows the current price of each variant
            CreateMap<CartItem, CartItemDto>()
                .ForMember(d => d.ProductId, o => o.MapFrom(s => s.ProductVariant!.ProductId))
                .ForMember(d => d.ProductName, o => o.MapFrom(s => s.ProductVariant!.Product!.Name))
                .ForMember(d => d.ProductModel, o => o.MapFrom(s => s.ProductVariant!.Product!.Model))
                .ForMember(d => d.SKU, o => o.MapFrom(s => s.ProductVariant!.SKU))
                .ForMember(d => d.Color, o => o.MapFrom(s => s.ProductVariant!.Color))
                .ForMember(d => d.RAM, o => o.MapFrom(s => s.ProductVariant!.RAM))
                .ForMember(d => d.Storage, o => o.MapFrom(s => s.ProductVariant!.Storage))
                .ForMember(d => d.UnitPrice, o => o.MapFrom(s => s.ProductVariant!.Price))
                .ForMember(d => d.Subtotal, o => o.MapFrom(s => s.ProductVariant!.Price * s.Quantity));

            CreateMap<Cart, CartDto>()
                .ForMember(d => d.Items, o => o.MapFrom(s => s.CartItems.OrderBy(i => i.Id)))
                .ForMember(d => d.TotalAmount, o => o.MapFrom(s => s.CartItems.Sum(i => i.ProductVariant!.Price * i.Quantity)));

            // Order & Payment: order items keep the price they were sold at
            CreateMap<OrderItem, OrderItemDto>()
                .ForMember(d => d.ProductId, o => o.MapFrom(s => s.ProductVariant!.ProductId))
                .ForMember(d => d.ProductName, o => o.MapFrom(s => s.ProductVariant!.Product!.Name))
                .ForMember(d => d.ProductModel, o => o.MapFrom(s => s.ProductVariant!.Product!.Model))
                .ForMember(d => d.SKU, o => o.MapFrom(s => s.ProductVariant!.SKU))
                .ForMember(d => d.Color, o => o.MapFrom(s => s.ProductVariant!.Color))
                .ForMember(d => d.RAM, o => o.MapFrom(s => s.ProductVariant!.RAM))
                .ForMember(d => d.Storage, o => o.MapFrom(s => s.ProductVariant!.Storage))
                .ForMember(d => d.Subtotal, o => o.MapFrom(s => s.UnitPrice * s.Quantity));

            CreateMap<Payment, PaymentDto>();

            CreateMap<Order, OrderDto>()
                .ForMember(d => d.CustomerName, o => o.MapFrom(s => s.Customer != null ? s.Customer.Name : s.WalkInName))
                .ForMember(d => d.CustomerPhone, o => o.MapFrom(s => s.Customer != null ? s.Customer.Phone : s.WalkInPhone))
                .ForMember(d => d.BranchName, o => o.MapFrom(s => s.Branch != null ? s.Branch.Name : null))
                .ForMember(d => d.EmployeeName, o => o.MapFrom(s => s.Employee != null && s.Employee.User != null ? s.Employee.User.Name : null))
                .ForMember(d => d.SoldBy, o => o.MapFrom(s => SoldBy(s)));

            CreateMap<RefundRequest, RefundRequestDto>()
                .ForMember(d => d.OrderId, o => o.MapFrom(s => s.Payment!.OrderId))
                .ForMember(d => d.Amount, o => o.MapFrom(s => s.Payment!.Amount))
                .ForMember(d => d.PaymentMethod, o => o.MapFrom(s => s.Payment!.PaymentMethod))
                .ForMember(d => d.RequestedByName, o => o.MapFrom(s => s.RequestedByEmployee != null && s.RequestedByEmployee.User != null ? s.RequestedByEmployee.User.Name : null))
                .ForMember(d => d.ReviewedByName, o => o.MapFrom(s => s.ReviewedByEmployee != null && s.ReviewedByEmployee.User != null ? s.ReviewedByEmployee.User.Name : null));
        }

        // Checkout always saves an account and an address. An order without both was made in store,
        // before sellers were recorded or by someone who has since been removed.
        private static string SoldBy(Order order) =>
            order.EmployeeId != null ? order.Employee?.User?.Name ?? "Not recorded"
            : order.CustomerId != null && order.ShippingAddress != null ? "Online"
            : "Not recorded";
    }
}
