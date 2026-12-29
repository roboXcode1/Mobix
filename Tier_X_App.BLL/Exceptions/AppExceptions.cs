namespace Tier_X_App.BLL.Exceptions
{
    // A refusal whose message is safe to show to the caller
    public abstract class AppException : Exception
    {
        protected AppException(string message) : base(message) { }

        public abstract int StatusCode { get; }
    }

    public class BadRequestException : AppException
    {
        public BadRequestException(string message) : base(message) { }
        public override int StatusCode => 400;
    }

    public class UnauthorizedException : AppException
    {
        public UnauthorizedException(string message) : base(message) { }
        public override int StatusCode => 401;
    }

    public class ForbiddenException : AppException
    {
        public ForbiddenException(string message) : base(message) { }
        public override int StatusCode => 403;
    }

    public class NotFoundException : AppException
    {
        public NotFoundException(string message) : base(message) { }
        public override int StatusCode => 404;
    }

    public class ConflictException : AppException
    {
        public ConflictException(string message) : base(message) { }
        public override int StatusCode => 409;
    }
}
