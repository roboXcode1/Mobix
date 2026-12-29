using Tier_X_App.DAL.EF;

namespace Tier_X_App.BLL.Exceptions
{
    public static class ErrorMapper
    {
        // The HTTP status and message for an exception, or null when it is unexpected
        public static (int StatusCode, string Message)? Describe(Exception exception) => exception switch
        {
            AppException app => (app.StatusCode, app.Message),
            DataConflictException conflict => (409, conflict.Message),
            _ => null
        };
    }
}
