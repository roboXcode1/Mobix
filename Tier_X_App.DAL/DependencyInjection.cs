using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Repositories;
using Tier_X_App.DAL.Storage;

namespace Tier_X_App.DAL
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddDataAccess(this IServiceCollection services, string connectionString, string uploadsPath)
        {
            services.AddDbContext<AppDbContext>(o => o.UseSqlServer(connectionString));

            services.AddScoped<IUnitOfWork, UnitOfWork>();
            services.AddScoped<ICompanyRepository, CompanyRepository>();
            services.AddScoped<IBranchRepository, BranchRepository>();
            services.AddScoped<IApplicationUserRepository, ApplicationUserRepository>();
            services.AddScoped<IExternalLoginRepository, ExternalLoginRepository>();
            services.AddScoped<IEmployeeRepository, EmployeeRepository>();
            services.AddScoped<IBrandRepository, BrandRepository>();
            services.AddScoped<ICategoryRepository, CategoryRepository>();
            services.AddScoped<IProductRepository, ProductRepository>();
            services.AddScoped<IProductVariantRepository, ProductVariantRepository>();
            services.AddScoped<IStockRepository, StockRepository>();
            services.AddScoped<ICartRepository, CartRepository>();
            services.AddScoped<ICartItemRepository, CartItemRepository>();
            services.AddScoped<IOrderRepository, OrderRepository>();
            services.AddScoped<IPaymentRepository, PaymentRepository>();
            services.AddScoped<IRefundRequestRepository, RefundRequestRepository>();
            services.AddScoped<IReportRepository, ReportRepository>();

            services.AddSingleton<IProductImageStore>(new ProductImageStore(uploadsPath));

            return services;
        }
    }
}
