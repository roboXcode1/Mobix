using Microsoft.EntityFrameworkCore;
using Tier_X_App.DAL.EF;

namespace Mobix.Tests
{
    internal static class LocalDb
    {
        // Every run gets its own throwaway database
        public static string NewConnectionString() =>
            $@"Server=(localdb)\MSSQLLocalDB;Database=MobixTests_{Guid.NewGuid():N};Integrated Security=True;MultipleActiveResultSets=True";

        public static AppDbContext Context(string connectionString) =>
            new(new DbContextOptionsBuilder<AppDbContext>().UseSqlServer(connectionString).Options);

        // Tests create and delete databases, so they must never reach a real server
        public static void Require(DbContext context)
        {
            var actual = context.Database.GetConnectionString();
            if (actual == null || !actual.Contains("(localdb)") || !actual.Contains("MobixTests_"))
                throw new InvalidOperationException("Tests may only run against a LocalDB test database");
        }
    }
}
