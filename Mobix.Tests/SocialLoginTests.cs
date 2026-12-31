using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using AspNet.Security.OAuth.GitHub;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;
using Xunit;

namespace Mobix.Tests
{
    // Runs the real Google and GitHub login code. Only the providers' own servers are replaced.
    public class SocialLoginTests : IClassFixture<ApiFixture>
    {
        private const string Shop = "http://localhost:3000";
        private const string Password = "test-password-1";

        private readonly ApiFixture _api;
        private readonly WebApplicationFactory<Program> _app;

        public SocialLoginTests(ApiFixture api)
        {
            _api = api;
            _app = WithKeys("test-id", "test-secret");
        }

        private WebApplicationFactory<Program> WithKeys(string id, string secret) => _api.WithWebHostBuilder(builder =>
        {
            foreach (var provider in new[] { "Google", "GitHub" })
            {
                builder.UseSetting($"Authentication:{provider}:ClientId", id);
                builder.UseSetting($"Authentication:{provider}:ClientSecret", secret);
            }

            builder.ConfigureTestServices(services =>
            {
                services.Configure<GoogleOptions>("google", o => o.BackchannelHttpHandler = new FakeProvider());
                services.Configure<GitHubAuthenticationOptions>("github", o => o.BackchannelHttpHandler = new FakeProvider());
            });
        });

        private record Person(string Id, string? Email, bool Verified = true, string? Name = "Social User");

        // Answers like Google and GitHub. The login code stands for the person signing in.
        private class FakeProvider : HttpMessageHandler
        {
            public static string CodeFor(Person person) => WebEncoders.Base64UrlEncode(JsonSerializer.SerializeToUtf8Bytes(person));

            protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
            {
                object body;
                if (request.Method == HttpMethod.Post)
                {
                    var form = QueryHelpers.ParseQuery(await request.Content!.ReadAsStringAsync(cancellationToken));
                    body = new { access_token = form["code"].ToString(), token_type = "Bearer" };
                }
                else
                {
                    var person = JsonSerializer.Deserialize<Person>(WebEncoders.Base64UrlDecode(request.Headers.Authorization!.Parameter!))!;
                    body = request.RequestUri!.AbsolutePath switch
                    {
                        // The profile's own email is never proof, so it must be ignored
                        "/user" => new { id = int.Parse(person.Id), login = "octocat", name = person.Name, email = "public-profile@example.test" },
                        "/user/emails" => new[]
                        {
                            new { email = (string?)"other@example.test", primary = false, verified = true },
                            new { email = person.Email, primary = true, verified = person.Verified }
                        },
                        _ => new { sub = person.Id, name = person.Name, email = person.Email, email_verified = person.Verified }
                    };
                }

                return new HttpResponseMessage(HttpStatusCode.OK)
                {
                    Content = new StringContent(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json")
                };
            }
        }

        private HttpClient Browser(WebApplicationFactory<Program>? app = null) =>
            (app ?? _app).CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

        private async Task<HttpClient> LoggedIn(string email)
        {
            var browser = Browser();
            (await browser.PostAsJsonAsync("/api/Auth/login", new { email, password = Password })).EnsureSuccessStatusCode();
            return browser;
        }

        private static async Task<Uri> Redirect(HttpClient browser, string url)
        {
            var response = await browser.GetAsync(url);
            Assert.True(response.StatusCode == HttpStatusCode.Redirect, $"{url} gave {(int)response.StatusCode}: {await response.Content.ReadAsStringAsync()}");
            return response.Headers.Location!;
        }

        // Up to the provider's login page. Returns the state it must hand back.
        private static async Task<string> Start(HttpClient browser, string provider, string query = "")
        {
            var location = await Redirect(browser, $"/api/Auth/external/{provider}{query}");
            Assert.Equal(provider == "google" ? "accounts.google.com" : "github.com", location.Host);
            var sent = QueryHelpers.ParseQuery(location.Query);
            Assert.Equal($"http://localhost/signin-{provider}", sent["redirect_uri"]);
            return sent["state"]!;
        }

        private static async Task<string> Finish(HttpClient browser, string provider, string state, Person person)
        {
            var url = QueryHelpers.AddQueryString($"/signin-{provider}",
                new Dictionary<string, string?> { ["code"] = FakeProvider.CodeFor(person), ["state"] = state });
            var complete = await Redirect(browser, url);
            return complete.IsAbsoluteUri ? complete.AbsoluteUri : (await Redirect(browser, complete.OriginalString)).AbsoluteUri;
        }

        // The whole trip. Returns the frontend address it ends on.
        private static async Task<string> Continue(HttpClient browser, string provider, Person person, string query = "") =>
            await Finish(browser, provider, await Start(browser, provider, query), person);

        private static async Task<JsonElement> Me(HttpClient browser) => await browser.GetFromJsonAsync<JsonElement>("/api/Auth/me");

        private static async Task<HttpStatusCode> MeStatus(HttpClient browser) => (await browser.GetAsync("/api/Auth/me")).StatusCode;

        private async Task<T> Query<T>(Func<AppDbContext, Task<T>> query)
        {
            using var scope = _app.Services.CreateScope();
            return await query(scope.ServiceProvider.GetRequiredService<AppDbContext>());
        }

        private Task<ApplicationUser?> UserWith(string email) =>
            Query(db => db.ApplicationUsers.Include(u => u.ExternalLogins).FirstOrDefaultAsync(u => u.Email == email));

        private async Task<string> Register()
        {
            var email = $"{Guid.NewGuid():N}@example.test";
            await ApiFixture.Created(Browser(), "/api/Auth/register", new { name = "Customer", email, password = Password });
            return email;
        }

        private static Person New(string? email = null, bool verified = true) =>
            new(Random.Shared.Next(1, int.MaxValue).ToString(), email ?? $"{Guid.NewGuid():N}@example.test", verified);

        [Theory]
        [InlineData("google")]
        [InlineData("github")]
        public async Task New_email_creates_a_customer_and_signs_in(string provider)
        {
            var person = New();
            var browser = Browser();

            Assert.Equal($"{Shop}/", await Continue(browser, provider, person));

            var me = await Me(browser);
            Assert.Equal(person.Email, me.GetProperty("email").GetString());
            Assert.Equal("Customer", me.GetProperty("role").GetString());
            Assert.Equal("Social User", me.GetProperty("name").GetString());
            // The same session as a password login: the cart works, staff pages don't
            Assert.Equal(HttpStatusCode.OK, (await browser.GetAsync("/api/Cart")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await browser.GetAsync("/api/Employee")).StatusCode);

            var user = await UserWith(person.Email!);
            Assert.Null(user!.PasswordHash);
            Assert.Equal((provider, person.Id), (user.ExternalLogins.Single().Provider, user.ExternalLogins.Single().ProviderUserId));

            Assert.Equal(HttpStatusCode.NoContent, (await browser.PostAsync("/api/Auth/logout", null)).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, await MeStatus(browser));
        }

        [Fact]
        public async Task Linked_login_signs_in_the_same_user_even_after_an_email_change()
        {
            var person = New();
            var first = Browser();
            await Continue(first, "google", person);
            var second = Browser();
            await Continue(second, "google", person with { Email = "changed@example.test" });

            Assert.Equal((await Me(first)).GetProperty("id").GetString(), (await Me(second)).GetProperty("id").GetString());
            Assert.Null(await UserWith("changed@example.test"));
        }

        [Theory]
        [InlineData("google")]
        [InlineData("github")]
        public async Task Existing_email_is_not_linked_or_signed_in(string provider)
        {
            var email = await Register();
            var browser = Browser();

            // Emails are compared without regard to case
            var end = await Continue(browser, provider, New(email.ToUpperInvariant()), "?next=%2Fcart");

            Assert.Equal($"{Shop}/login?error=email_in_use&provider={provider}&next=%2Fcart", end);
            Assert.Equal(HttpStatusCode.Unauthorized, await MeStatus(browser));
            Assert.Empty((await UserWith(email))!.ExternalLogins);
        }

        [Fact]
        public async Task Staff_email_is_refused_the_same_way()
        {
            var browser = Browser();
            Assert.Contains("error=email_in_use", await Continue(browser, "google", New("manager@example.test")));
            Assert.Equal(HttpStatusCode.Unauthorized, await MeStatus(browser));
        }

        [Theory]
        [InlineData("google")]
        [InlineData("github")]
        public async Task Unverified_email_is_refused(string provider)
        {
            var person = New(verified: false);
            var browser = Browser();

            Assert.Contains("error=no_verified_email", await Continue(browser, provider, person));
            Assert.Equal(HttpStatusCode.Unauthorized, await MeStatus(browser));
            Assert.Null(await UserWith(person.Email!));
            Assert.Null(await UserWith("public-profile@example.test"));
        }

        [Fact]
        public async Task Linking_from_the_account_makes_the_provider_work()
        {
            var email = await Register();
            var person = New();
            var browser = await LoggedIn(email);

            Assert.Equal($"{Shop}/account?linked=github", await Continue(browser, "github", person, "?link=true"));

            var other = Browser();
            Assert.Equal($"{Shop}/", await Continue(other, "github", person));
            Assert.Equal(email, (await Me(other)).GetProperty("email").GetString());
        }

        [Fact]
        public async Task Linked_staff_go_to_the_staff_area_and_removed_staff_are_refused()
        {
            var (_, employeeId) = await _api.NewEmployee("Sales Employee");
            var email = await Query(db => db.Employees.Where(e => e.Id == employeeId).Select(e => e.User!.Email).SingleAsync());
            var person = New();
            Assert.EndsWith("/account?linked=google", await Continue(await LoggedIn(email), "google", person, "?link=true"));

            var browser = Browser();
            Assert.Equal($"{Shop}/staff", await Continue(browser, "google", person));
            var me = await Me(browser);
            Assert.Equal("Employee", me.GetProperty("role").GetString());
            Assert.Equal(_api.BranchId, me.GetProperty("branchId").GetInt32());

            Assert.Equal(HttpStatusCode.NoContent, (await _api.Manager.DeleteAsync($"/api/Employee/{employeeId}")).StatusCode);
            var removed = Browser();
            Assert.Contains("error=account_disabled", await Continue(removed, "google", person));
            Assert.Equal(HttpStatusCode.Unauthorized, await MeStatus(removed));
        }

        [Fact]
        public async Task Linking_needs_the_session_that_asked()
        {
            Assert.Equal($"{Shop}/login?error=login_required&next=%2Faccount",
                (await Redirect(Browser(), "/api/Auth/external/google?link=true")).AbsoluteUri);

            // Another site sends the visitor to the link address
            var browser = await LoggedIn(await Register());
            var request = new HttpRequestMessage(HttpMethod.Get, "/api/Auth/external/google?link=true");
            request.Headers.Add("Sec-Fetch-Site", "cross-site");
            Assert.Contains("error=login_required", (await browser.SendAsync(request)).Headers.Location!.AbsoluteUri);

            // Someone else signs in on the same browser half-way through
            var state = await Start(browser, "google", "?link=true");
            var secondEmail = await Register();
            await browser.PostAsJsonAsync("/api/Auth/login", new { email = secondEmail, password = Password });
            Assert.Contains("error=login_required", await Finish(browser, "google", state, New()));
            Assert.Empty((await UserWith(secondEmail))!.ExternalLogins);
        }

        [Fact]
        public async Task A_provider_account_belongs_to_one_user()
        {
            var person = New();
            await Continue(Browser(), "google", person);

            var browser = await LoggedIn(await Register());
            Assert.Equal($"{Shop}/account?error=linked_to_other&provider=google", await Continue(browser, "google", person, "?link=true"));

            Assert.EndsWith("linked=google", await Continue(browser, "google", New(), "?link=true"));
            Assert.Contains("error=already_linked", await Continue(browser, "google", New(), "?link=true"));
        }

        [Fact]
        public async Task Last_way_to_sign_in_cannot_be_unlinked()
        {
            var person = New();
            var browser = Browser();
            await Continue(browser, "google", person);

            Assert.Equal(HttpStatusCode.Conflict, (await browser.DeleteAsync("/api/Auth/external-logins/google")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await browser.DeleteAsync("/api/Auth/external-logins/github")).StatusCode);

            // A second provider is another way in
            await Continue(browser, "github", New(), "?link=true");
            Assert.Equal(HttpStatusCode.NoContent, (await browser.DeleteAsync("/api/Auth/external-logins/google")).StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, (await browser.DeleteAsync("/api/Auth/external-logins/github")).StatusCode);

            // So is a password
            (await browser.PostAsJsonAsync("/api/Auth/set-password", new { newPassword = Password })).EnsureSuccessStatusCode();
            Assert.Equal(HttpStatusCode.NoContent, (await browser.DeleteAsync("/api/Auth/external-logins/github")).StatusCode);
            Assert.Equal(person.Email, (await Me(await LoggedIn(person.Email!))).GetProperty("email").GetString());
        }

        [Fact]
        public async Task User_without_a_password_fails_safely_until_they_set_one()
        {
            var person = New();
            var browser = Browser();
            await Continue(browser, "google", person);

            foreach (var password in new[] { "x", ":", Password })
            {
                var login = await Browser().PostAsJsonAsync("/api/Auth/login", new { email = person.Email, password });
                Assert.Equal(HttpStatusCode.Unauthorized, login.StatusCode);
                Assert.Contains("Invalid email or password", await login.Content.ReadAsStringAsync());
            }

            var change = await browser.PatchAsJsonAsync("/api/Auth/change-password", new { currentPassword = "x", newPassword = Password });
            Assert.Equal(HttpStatusCode.BadRequest, change.StatusCode);

            var methods = await browser.GetFromJsonAsync<JsonElement>("/api/Auth/external-logins");
            Assert.False(methods.GetProperty("hasPassword").GetBoolean());
            Assert.True(methods.GetProperty("providers")[0].GetProperty("linked").GetBoolean());
            Assert.False(methods.GetProperty("providers")[1].GetProperty("linked").GetBoolean());

            Assert.Equal(HttpStatusCode.BadRequest, (await browser.PostAsJsonAsync("/api/Auth/set-password", new { newPassword = "short" })).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await browser.PostAsJsonAsync("/api/Auth/set-password", new { newPassword = Password })).StatusCode);
            await LoggedIn(person.Email!);

            // Not a way around the current password
            Assert.Equal(HttpStatusCode.Conflict, (await browser.PostAsJsonAsync("/api/Auth/set-password", new { newPassword = "another-1" })).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await Browser().PostAsJsonAsync("/api/Auth/set-password", new { newPassword = Password })).StatusCode);
        }

        [Fact]
        public async Task Cancelled_forged_and_unfinished_logins_are_refused()
        {
            var browser = Browser();
            var state = await Start(browser, "google", "?next=%2Fcart");
            Assert.Equal($"{Shop}/login?error=cancelled&provider=google&next=%2Fcart",
                (await Redirect(browser, $"/signin-google?error=access_denied&state={Uri.EscapeDataString(state)}")).AbsoluteUri);

            // A state made in another browser: the CSRF check
            var foreignState = await Start(Browser(), "google");
            Assert.Contains("error=failed", await Finish(browser, "google", foreignState, New()));
            Assert.Contains("error=failed", await Finish(browser, "google", "made-up", New()));

            Assert.Contains("error=failed", (await Redirect(Browser(), "/api/Auth/external/complete")).AbsoluteUri);
            Assert.Equal(HttpStatusCode.Unauthorized, await MeStatus(browser));
        }

        [Fact]
        public async Task External_cookie_is_used_once()
        {
            var browser = Browser();
            await Continue(browser, "google", New());
            await browser.PostAsync("/api/Auth/logout", null);

            Assert.Contains("error=failed", (await Redirect(browser, "/api/Auth/external/complete")).AbsoluteUri);
            Assert.Equal(HttpStatusCode.Unauthorized, await MeStatus(browser));
        }

        [Theory]
        [InlineData("/cart?a=1", "/cart?a=1")]
        [InlineData("//evil.example", "/")]
        [InlineData("/\\evil.example", "/")]
        [InlineData("https://evil.example", "/")]
        [InlineData("/\t/evil.example", "/")]
        [InlineData("@evil.example", "/")]
        public async Task Redirects_stay_on_the_frontend(string next, string expected)
        {
            Assert.Equal(Shop + expected, await Continue(Browser(), "google", New(), $"?next={Uri.EscapeDataString(next)}"));
        }

        [Fact]
        public async Task Only_known_and_configured_providers_are_used()
        {
            Assert.Equal(HttpStatusCode.NotFound, (await Browser().GetAsync("/api/Auth/external/facebook")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await Browser().GetAsync("/api/Auth/external/External")).StatusCode);

            // Without keys the API starts, and everything else works
            await using var bare = WithKeys("", "");
            var browser = Browser(bare);
            Assert.Equal(HttpStatusCode.OK, (await browser.GetAsync("/api/Product")).StatusCode);
            Assert.Equal($"{Shop}/login?error=not_configured&provider=github",
                (await Redirect(browser, "/api/Auth/external/github")).AbsoluteUri);
        }
    }
}
