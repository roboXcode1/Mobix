using Tier_X_App.BLL.Exceptions;

namespace Mobix.Middleware
{
    // Turns every exception into the { message } shape the frontend already reads
    public class ExceptionMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<ExceptionMiddleware> _logger;

        public ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger)
        {
            _next = next;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            try
            {
                await _next(context);
            }
            catch (Exception ex) when (!context.Response.HasStarted)
            {
                var error = ErrorMapper.Describe(ex);
                if (error == null)
                    _logger.LogError(ex, "Unhandled error on {Method} {Path}", context.Request.Method, context.Request.Path);

                context.Response.StatusCode = error?.StatusCode ?? 500;
                await context.Response.WriteAsJsonAsync(new { message = error?.Message ?? "An unexpected error occurred" });
            }
        }
    }
}
