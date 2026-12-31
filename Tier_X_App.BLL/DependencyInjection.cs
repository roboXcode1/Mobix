using Microsoft.Extensions.DependencyInjection;
using Tier_X_App.BLL.Mapping;
using Tier_X_App.BLL.Services;
using Tier_X_App.DAL;

namespace Tier_X_App.BLL
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddBusinessLogic(this IServiceCollection services, string connectionString, string uploadsPath)
        {
            services.AddDataAccess(connectionString, uploadsPath); // BLL wires up the DAL
            services.AddAutoMapper(cfg => { }, typeof(MobixProfile).Assembly);

            services.AddScoped<ICompanyService, CompanyService>();
            services.AddScoped<IBranchService, BranchService>();
            services.AddScoped<IAuthService, AuthService>();
            services.AddScoped<IExternalLoginService, ExternalLoginService>();
            services.AddScoped<IApplicationUserService, ApplicationUserService>();
            services.AddScoped<IEmployeeService, EmployeeService>();
            services.AddScoped<IBrandService, BrandService>();
            services.AddScoped<ICategoryService, CategoryService>();
            services.AddScoped<IProductService, ProductService>();
            services.AddScoped<IProductImageService, ProductImageService>();
            services.AddScoped<IProductVariantService, ProductVariantService>();
            services.AddScoped<IStockService, StockService>();
            services.AddScoped<ICartService, CartService>();
            services.AddScoped<IOrderService, OrderService>();
            services.AddScoped<IPaymentService, PaymentService>();
            services.AddScoped<IRefundRequestService, RefundRequestService>();
            services.AddScoped<IDashboardService, DashboardService>();
            services.AddScoped<IReportService, ReportService>();

            return services;
        }
    }
}
