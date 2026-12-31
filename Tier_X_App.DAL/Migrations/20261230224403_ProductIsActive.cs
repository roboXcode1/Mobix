using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Tier_X_App.DAL.Migrations
{
    /// <inheritdoc />
    public partial class ProductIsActive : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Existing products stay on sale
            migrationBuilder.AddColumn<bool>(
                name: "IsActive",
                table: "products",
                type: "bit",
                nullable: false,
                defaultValue: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsActive",
                table: "products");
        }
    }
}
