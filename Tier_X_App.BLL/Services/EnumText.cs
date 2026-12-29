using Tier_X_App.BLL.Exceptions;

namespace Tier_X_App.BLL.Services
{
    internal static class EnumText
    {
        // Accepts the enum's name in any casing; numbers are refused
        public static T Parse<T>(string? text, string what) where T : struct, Enum
        {
            var name = Enum.GetNames<T>().FirstOrDefault(n => string.Equals(n, text?.Trim(), StringComparison.OrdinalIgnoreCase));
            if (name == null)
                throw new BadRequestException($"Invalid {what} '{text}'. Use one of: {string.Join(", ", Enum.GetNames<T>())}");

            return Enum.Parse<T>(name);
        }
    }
}
