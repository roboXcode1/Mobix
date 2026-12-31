using Microsoft.Extensions.FileProviders;
using Mobix.Guard;
using Mobix.Middleware;
using Tier_X_App.BLL;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

// Uploaded product pictures. Keep this folder when publishing a new version.
var uploadsPath = Path.GetFullPath(
    builder.Configuration["Uploads:Path"] ?? Path.Combine("App_Data", "uploads"), builder.Environment.ContentRootPath);
Directory.CreateDirectory(uploadsPath);

builder.Services.AddBusinessLogic(builder.Configuration.GetConnectionString("AppDbContext")!, uploadsPath);

// The frontend origins that may call the API with the session cookie
const string FrontendCors = "Frontend";
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options => options.AddPolicy(FrontendCors, policy => policy
    .WithOrigins(allowedOrigins)
    .AllowAnyHeader()
    .AllowAnyMethod()
    .AllowCredentials()));

builder.Services.AddDistributedMemoryCache();
builder.Services.AddSession(options =>
{
    options.IdleTimeout = TimeSpan.FromMinutes(30);
    options.Cookie.HttpOnly = true;
    options.Cookie.IsEssential = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.Cookie.SecurePolicy = CookieSecurePolicy.None;
});

builder.Services.AddSocialLogin(builder.Configuration);

var app = builder.Build();

// Configure the HTTP request pipeline.
app.UseMiddleware<ExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}
else
{
    app.UseHttpsRedirection();
}

app.UseCors(FrontendCors);

// Under /api, so the frontend's existing proxy serves the pictures too
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(uploadsPath),
    RequestPath = "/api/uploads",
    OnPrepareResponse = c =>
    {
        c.Context.Response.Headers.XContentTypeOptions = "nosniff";
        c.Context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
    }
});

app.UseSession();

// Answers the provider callbacks, /signin-google and /signin-github
app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();

app.Run();
