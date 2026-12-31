using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.DAL.EF.Configurations
{
    public class CartConfiguration : IEntityTypeConfiguration<Cart>
    {
        public void Configure(EntityTypeBuilder<Cart> builder)
        {
            builder.Property(c => c.Status).HasConversion<string>().HasMaxLength(30);

            builder.HasIndex(c => c.CustomerId);

            // Only one Active cart per customer
            builder.HasIndex(c => c.CustomerId, "IX_carts_CustomerId_Active")
                .IsUnique()
                .HasFilter("[Status] = N'Active'");

            builder.HasOne(c => c.Customer)
                .WithMany(u => u.Carts)
                .HasForeignKey(c => c.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }

    public class CartItemConfiguration : IEntityTypeConfiguration<CartItem>
    {
        public void Configure(EntityTypeBuilder<CartItem> builder)
        {
            builder.HasIndex(i => new { i.CartId, i.ProductVariantId }).IsUnique();

            builder.HasOne(i => i.Cart)
                .WithMany(c => c.CartItems)
                .HasForeignKey(i => i.CartId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.HasOne(i => i.ProductVariant)
                .WithMany(v => v.CartItems)
                .HasForeignKey(i => i.ProductVariantId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }

    public class OrderConfiguration : IEntityTypeConfiguration<Order>
    {
        public void Configure(EntityTypeBuilder<Order> builder)
        {
            builder.Property(o => o.Status).HasConversion<string>().HasMaxLength(30);
            builder.Property(o => o.TotalAmount).HasPrecision(18, 2);

            builder.HasOne(o => o.Customer)
                .WithMany(u => u.Orders)
                .HasForeignKey(o => o.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(o => o.Branch)
                .WithMany(b => b.Orders)
                .HasForeignKey(o => o.BranchId)
                .OnDelete(DeleteBehavior.Restrict);

            // Removing an employee keeps their sales
            builder.HasOne(o => o.Employee)
                .WithMany(e => e.Orders)
                .HasForeignKey(o => o.EmployeeId)
                .OnDelete(DeleteBehavior.SetNull);
        }
    }

    public class OrderItemConfiguration : IEntityTypeConfiguration<OrderItem>
    {
        public void Configure(EntityTypeBuilder<OrderItem> builder)
        {
            builder.Property(i => i.UnitPrice).HasPrecision(18, 2);
            builder.HasIndex(i => new { i.OrderId, i.ProductVariantId }).IsUnique();

            builder.HasOne(i => i.Order)
                .WithMany(o => o.OrderItems)
                .HasForeignKey(i => i.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.HasOne(i => i.ProductVariant)
                .WithMany(v => v.OrderItems)
                .HasForeignKey(i => i.ProductVariantId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }

    public class PaymentConfiguration : IEntityTypeConfiguration<Payment>
    {
        public void Configure(EntityTypeBuilder<Payment> builder)
        {
            builder.Property(p => p.Amount).HasPrecision(18, 2);
            builder.Property(p => p.PaymentMethod).HasConversion<string>().HasMaxLength(50);
            builder.Property(p => p.Status).HasConversion<string>().HasMaxLength(30);

            builder.HasIndex(p => p.TransactionId)
                .IsUnique()
                .HasFilter("[TransactionId] IS NOT NULL");

            builder.HasOne(p => p.Order)
                .WithMany(o => o.Payments)
                .HasForeignKey(p => p.OrderId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }

    public class RefundRequestConfiguration : IEntityTypeConfiguration<RefundRequest>
    {
        public void Configure(EntityTypeBuilder<RefundRequest> builder)
        {
            builder.Property(r => r.Status).HasConversion<string>().HasMaxLength(30);

            builder.HasIndex(r => r.PaymentId);

            // Only one Pending request per payment
            builder.HasIndex(r => r.PaymentId, "IX_refund_requests_PaymentId_Pending")
                .IsUnique()
                .HasFilter("[Status] = N'Pending'");

            builder.HasOne(r => r.Payment)
                .WithMany()
                .HasForeignKey(r => r.PaymentId)
                .OnDelete(DeleteBehavior.Restrict);

            // SQL Server refuses SET NULL on two links to one table, so EmployeeService clears these itself
            builder.HasOne(r => r.RequestedByEmployee)
                .WithMany()
                .HasForeignKey(r => r.RequestedByEmployeeId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasOne(r => r.ReviewedByEmployee)
                .WithMany()
                .HasForeignKey(r => r.ReviewedByEmployeeId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
