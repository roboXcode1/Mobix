using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text.Json;
using AspNet.Security.OAuth.GitHub;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.OAuth;
using Microsoft.AspNetCore.WebUtilities;
using Tier_X_App.BLL;
using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;

namespace Mobix.Guard
{
    // "Continue with Google" and "Continue with GitHub". The providers only prove who someone is:
    // the login itself is still the normal session.
    public static class SocialLogin
    {
        // Holds the provider's answer between its callback and the completion endpoint
        public const string ExternalCookie = "External";
        public const string CompletePath = "/api/Auth/external/complete";

        private const string VerifiedEmailClaim = "mobix:verified_email";
        private const string LinkUserKey = "mobix:link_user";
        private const string NextKey = "mobix:next";
        private const string ProviderKey = "mobix:provider";

        public static void AddSocialLogin(this IServiceCollection services, IConfiguration configuration)
        {
            var auth = services.AddAuthentication(options => options.DefaultSignInScheme = ExternalCookie)
                .AddCookie(ExternalCookie, options =>
                {
                    options.Cookie.Name = "Mobix.External";
                    options.Cookie.HttpOnly = true;
                    options.Cookie.SameSite = SameSiteMode.Lax;
                    options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
                    options.ExpireTimeSpan = TimeSpan.FromMinutes(5);
                    options.SlidingExpiration = false;
                });

            // A provider without keys is left out, so the API still starts
            if (Keys(configuration, "Google") is var (googleId, googleSecret))
            {
                auth.AddGoogle(ExternalProviders.Google, options =>
                {
                    Configure(options, googleId, googleSecret, "/signin-google");
                    options.Events.OnCreatingTicket = context =>
                    {
                        if (IsTrue(context.User, "email_verified") || IsTrue(context.User, "verified_email"))
                            AddVerifiedEmail(context, context.User.GetString("email"));
                        return Task.CompletedTask;
                    };
                });
            }

            if (Keys(configuration, "GitHub") is var (gitHubId, gitHubSecret))
            {
                auth.AddGitHub(ExternalProviders.GitHub, options =>
                {
                    Configure(options, gitHubId, gitHubSecret, "/signin-github");
                    options.Scope.Add("user:email");
                    // The package would also accept an unverified address, so the emails are read here instead
                    options.UserEmailsEndpoint = string.Empty;
                    options.Events.OnCreatingTicket = async context => AddVerifiedEmail(context, await GitHubEmail(context));
                });
            }
        }

        // The providers this server has keys for
        public static async Task<List<string>> ConfiguredProviders(this HttpContext context)
        {
            var schemes = context.RequestServices.GetRequiredService<IAuthenticationSchemeProvider>();
            var names = (await schemes.GetAllSchemesAsync()).Select(s => s.Name).ToHashSet();
            return ExternalProviders.All.Where(names.Contains).ToList();
        }

        // Signed and encrypted by the framework, so the browser cannot change any of it
        public static AuthenticationProperties NewAttempt(string provider, string? next, string? linkUserId)
        {
            var attempt = new AuthenticationProperties { RedirectUri = CompletePath };
            attempt.Items[ProviderKey] = provider;
            attempt.Items[NextKey] = next;
            attempt.Items[LinkUserKey] = linkUserId;
            return attempt;
        }

        // The user who asked to link a provider, or null for a login
        public static string? LinkUser(AuthenticationProperties? attempt) => Item(attempt, LinkUserKey);
        public static string? Next(AuthenticationProperties? attempt) => Item(attempt, NextKey);
        public static string? Provider(AuthenticationProperties? attempt) => Item(attempt, ProviderKey);

        public static ExternalIdentityDto Identity(string provider, ClaimsPrincipal principal) => new()
        {
            Provider = provider,
            ProviderUserId = principal.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty,
            VerifiedEmail = principal.FindFirstValue(VerifiedEmailClaim),
            // GitHub's normal name claim is the username
            Name = principal.FindFirstValue(GitHubAuthenticationConstants.Claims.Name) ?? principal.FindFirstValue(ClaimTypes.Name)
        };

        // A page of the frontend. Its address is fixed by configuration, so only the path can vary.
        public static string FrontendUrl(HttpContext context, string? path, params (string Key, string? Value)[] query)
        {
            var configuration = context.RequestServices.GetRequiredService<IConfiguration>();
            var root = new Uri(configuration["Frontend:Url"] ?? "http://localhost:3000");
            var url = new Uri(root, SafePath(path) ?? "/").AbsoluteUri;
            return QueryHelpers.AddQueryString(url, query.Where(q => q.Value != null).ToDictionary(q => q.Key, q => q.Value));
        }

        // Only a path on the frontend itself: "//host", "/\host" and full addresses are dropped
        public static string? SafePath(string? path) =>
            path != null && path.Length <= 500 && path.StartsWith('/') && !path.StartsWith("//")
            && !path.Contains('\\') && !path.Any(char.IsControl)
                ? path
                : null;

        // Back to the page the attempt started from, with a reason it can explain
        public static string ErrorUrl(HttpContext context, AuthenticationProperties? attempt, string code) =>
            LinkUser(attempt) != null
                ? FrontendUrl(context, "/account", ("error", code), ("provider", Provider(attempt)))
                : FrontendUrl(context, "/login", ("error", code), ("provider", Provider(attempt)), ("next", Next(attempt)));

        private static void Configure(OAuthOptions options, string clientId, string clientSecret, string callbackPath)
        {
            options.ClientId = clientId;
            options.ClientSecret = clientSecret;
            options.CallbackPath = callbackPath;
            options.SignInScheme = ExternalCookie;
            options.SaveTokens = false;

            // The state check stays on. Both providers come back with a normal link, so Lax is enough.
            options.CorrelationCookie.SameSite = SameSiteMode.Lax;
            options.CorrelationCookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;

            options.Events.OnAccessDenied = context =>
            {
                context.Response.Redirect(ErrorUrl(context.HttpContext, context.Properties, ExternalLoginException.Cancelled));
                context.HandleResponse();
                return Task.CompletedTask;
            };
            options.Events.OnRemoteFailure = context =>
            {
                context.Response.Redirect(ErrorUrl(context.HttpContext, context.Properties, ExternalLoginException.Failed));
                context.HandleResponse();
                return Task.CompletedTask;
            };
        }

        private static (string Id, string Secret)? Keys(IConfiguration configuration, string name)
        {
            var id = configuration[$"Authentication:{name}:ClientId"];
            var secret = configuration[$"Authentication:{name}:ClientSecret"];
            return string.IsNullOrWhiteSpace(id) || string.IsNullOrWhiteSpace(secret) ? null : (id, secret);
        }

        // An empty value comes back from the provider trip as "", not null
        private static string? Item(AuthenticationProperties? attempt, string key) =>
            attempt != null && attempt.Items.TryGetValue(key, out var value) && value != "" ? value : null;

        private static bool IsTrue(JsonElement user, string name) =>
            string.Equals(user.GetString(name), "true", StringComparison.OrdinalIgnoreCase);

        private static void AddVerifiedEmail(OAuthCreatingTicketContext context, string? email)
        {
            if (!string.IsNullOrWhiteSpace(email))
                context.Identity!.AddClaim(new Claim(VerifiedEmailClaim, email));
        }

        // The primary address, only if GitHub has verified it
        private static async Task<string?> GitHubEmail(OAuthCreatingTicketContext context)
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, "https://api.github.com/user/emails");
            request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.github+json"));
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", context.AccessToken);

            using var response = await context.Backchannel.SendAsync(request, context.HttpContext.RequestAborted);
            response.EnsureSuccessStatusCode();

            using var emails = JsonDocument.Parse(await response.Content.ReadAsStringAsync(context.HttpContext.RequestAborted));
            return emails.RootElement.EnumerateArray()
                .Where(e => e.GetProperty("primary").GetBoolean() && e.GetProperty("verified").GetBoolean())
                .Select(e => e.GetProperty("email").GetString())
                .FirstOrDefault();
        }
    }
}
