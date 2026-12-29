using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Tier_X_App.DAL.Migrations
{
    // Hand-written so that no data is lost. EF runs it in one transaction:
    // any THROW below leaves the database exactly as it was.
    /// <inheritdoc />
    public partial class ProductVariantsAndSalesChanges : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            CheckExistingData(migrationBuilder);
            RenameBrands(migrationBuilder);
            CreateVariants(migrationBuilder);
            MoveToVariants(migrationBuilder);
            MergeDuplicates(migrationBuilder);
            DeductStockForPendingOrders(migrationBuilder);
            DropOldColumns(migrationBuilder);
            ChangeOrdersAndPayments(migrationBuilder);
            AddConstraints(migrationBuilder);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Variants, merged rows and in-store sales cannot be turned back into the old shape
            throw new NotSupportedException("This migration cannot be reverted. Restore the backup taken before it.");
        }

        // Stops before anything changes if the data needs a person to look at it
        private static void CheckExistingData(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
DECLARE @bad nvarchar(1500), @message nvarchar(2048);
SELECT @bad = STRING_AGG(CONCAT(N'payment ', Id, N' = ''', PaymentMethod, N''''), N'; ')
FROM payments
WHERE LTRIM(RTRIM(PaymentMethod)) NOT IN
    (N'Cash on delivery', N'Cash', N'Card', N'Mobile banking', N'MobileBanking', N'bKash', N'Mobile Financial Service',
     N'Bank transfer', N'BankTransfer');
IF @bad IS NOT NULL
BEGIN
    SET @message = CONCAT(N'Migration stopped. Unrecognised payment methods: ', @bad);
    THROW 50001, @message, 1;
END");

            migrationBuilder.Sql(@"
DECLARE @bad nvarchar(1500), @message nvarchar(2048);
SELECT @bad = STRING_AGG(CONCAT(Source, N' ', Id, N' = ''', Value, N''''), N'; ')
FROM (
    SELECT N'user' AS Source, CAST(Id AS nvarchar(100)) AS Id, Role AS Value FROM application_users
        WHERE Role NOT IN (N'Customer', N'Employee')
    UNION ALL
    SELECT N'cart', CAST(Id AS nvarchar(100)), Status FROM carts
        WHERE Status NOT IN (N'Active', N'Completed')
    UNION ALL
    SELECT N'order', CAST(Id AS nvarchar(100)), Status FROM orders
        WHERE Status NOT IN (N'Pending', N'Confirmed', N'Rejected', N'Processing', N'Shipped', N'Delivered', N'Cancelled')
    UNION ALL
    SELECT N'payment', CAST(Id AS nvarchar(100)), Status FROM payments
        WHERE Status NOT IN (N'Pending', N'Paid', N'Failed', N'Refunded', N'Cancelled')
) AS invalid;
IF @bad IS NOT NULL
BEGIN
    SET @message = CONCAT(N'Migration stopped. Unrecognised role or status values: ', @bad);
    THROW 50002, @message, 1;
END");

            // The same product twice in one order can only be merged if both rows have one price
            migrationBuilder.Sql(@"
DECLARE @bad nvarchar(1500), @message nvarchar(2048);
SELECT @bad = STRING_AGG(CONCAT(N'order ', OrderId, N' product ', ProductId), N'; ')
FROM (SELECT OrderId, ProductId FROM order_items GROUP BY OrderId, ProductId HAVING MIN(UnitPrice) <> MAX(UnitPrice)) AS mixed;
IF @bad IS NOT NULL
BEGIN
    SET @message = CONCAT(N'Migration stopped. Duplicate order rows with different prices: ', @bad);
    THROW 50003, @message, 1;
END");

            // Pending orders have not taken their stock yet; under the new rules they must
            migrationBuilder.Sql(@"
DECLARE @bad nvarchar(1500), @message nvarchar(2048);
SELECT @bad = STRING_AGG(CONCAT(N'branch ', n.BranchId, N' product ', n.ProductId,
    N' needs ', n.Needed, N' has ', ISNULL(s.Quantity, 0)), N'; ')
FROM (
    SELECT o.BranchId, i.ProductId, SUM(i.Quantity) AS Needed
    FROM orders o JOIN order_items i ON i.OrderId = o.Id
    WHERE o.Status = N'Pending'
    GROUP BY o.BranchId, i.ProductId
) AS n
LEFT JOIN stocks s ON s.BranchId = n.BranchId AND s.ProductId = n.ProductId
WHERE s.Id IS NULL OR s.Quantity < n.Needed;
IF @bad IS NOT NULL
BEGIN
    SET @message = CONCAT(N'Migration stopped. Not enough stock for the pending orders (add stock or cancel them): ', @bad);
    THROW 50004, @message, 1;
END");
        }

        // Renames in place: every brand row and every product's link to it is kept
        private static void RenameBrands(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameTable(name: "phone_brands", newName: "brands");
            migrationBuilder.Sql("EXEC sp_rename N'PK_phone_brands', N'PK_brands', N'OBJECT';");
            migrationBuilder.RenameIndex(name: "IX_phone_brands_Name", table: "brands", newName: "IX_brands_Name");

            migrationBuilder.RenameColumn(name: "PhoneBrandId", table: "products", newName: "BrandId");
            migrationBuilder.RenameIndex(name: "IX_products_PhoneBrandId", table: "products", newName: "IX_products_BrandId");
            migrationBuilder.Sql("EXEC sp_rename N'FK_products_phone_brands_PhoneBrandId', N'FK_products_brands_BrandId', N'OBJECT';");
        }

        private static void CreateVariants(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "product_variants",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ProductId = table.Column<int>(type: "int", nullable: false),
                    SKU = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    Color = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    RAM = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    Storage = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    Price = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_product_variants", x => x.Id);
                    table.ForeignKey(
                        name: "FK_product_variants_products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "products",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            // One default variant per existing product, at the product's price
            migrationBuilder.Sql(@"
INSERT INTO product_variants (ProductId, SKU, Color, Price)
SELECT Id, CONCAT(N'P', Id, N'-DEFAULT'), N'Default', Price FROM products;");
        }

        private static void MoveToVariants(MigrationBuilder migrationBuilder)
        {
            foreach (var table in new[] { "stocks", "cart_items", "order_items" })
            {
                migrationBuilder.AddColumn<int>(name: "ProductVariantId", table: table, type: "int", nullable: true);

                // Right after the insert above, each product has exactly one variant
                migrationBuilder.Sql($@"
UPDATE t SET t.ProductVariantId = v.Id
FROM {table} t JOIN product_variants v ON v.ProductId = t.ProductId;");

                migrationBuilder.AlterColumn<int>(
                    name: "ProductVariantId",
                    table: table,
                    type: "int",
                    nullable: false,
                    oldClrType: typeof(int),
                    oldType: "int",
                    oldNullable: true);
            }
        }

        private static void MergeDuplicates(MigrationBuilder migrationBuilder)
        {
            // Several active carts for one customer: move the items into the oldest one
            migrationBuilder.Sql(@"
UPDATE i SET i.CartId = k.KeepId
FROM cart_items i
JOIN carts c ON c.Id = i.CartId AND c.Status = N'Active'
JOIN (SELECT CustomerId, MIN(Id) AS KeepId FROM carts WHERE Status = N'Active' GROUP BY CustomerId) AS k
    ON k.CustomerId = c.CustomerId
WHERE i.CartId <> k.KeepId;");

            migrationBuilder.Sql(@"
UPDATE c SET c.Status = N'Completed'
FROM carts c
JOIN (SELECT CustomerId, MIN(Id) AS KeepId FROM carts WHERE Status = N'Active' GROUP BY CustomerId) AS k
    ON k.CustomerId = c.CustomerId
WHERE c.Status = N'Active' AND c.Id <> k.KeepId;");

            // Same item twice in a cart: add the quantities, up to the cart limit of 1000
            migrationBuilder.Sql(@"
UPDATE i SET i.Quantity = CASE WHEN d.Total > 1000 THEN 1000 ELSE d.Total END
FROM cart_items i
JOIN (SELECT MIN(Id) AS KeepId, SUM(CAST(Quantity AS bigint)) AS Total
      FROM cart_items GROUP BY CartId, ProductVariantId HAVING COUNT(*) > 1) AS d ON d.KeepId = i.Id;");

            migrationBuilder.Sql(@"
DELETE i
FROM cart_items i
JOIN (SELECT CartId, ProductVariantId, MIN(Id) AS KeepId FROM cart_items GROUP BY CartId, ProductVariantId) AS d
    ON d.CartId = i.CartId AND d.ProductVariantId = i.ProductVariantId
WHERE i.Id <> d.KeepId;");

            // Same item twice in an order (same price, checked above): add the quantities
            migrationBuilder.Sql(@"
UPDATE i SET i.Quantity = d.Total
FROM order_items i
JOIN (SELECT MIN(Id) AS KeepId, SUM(Quantity) AS Total
      FROM order_items GROUP BY OrderId, ProductVariantId HAVING COUNT(*) > 1) AS d ON d.KeepId = i.Id;");

            migrationBuilder.Sql(@"
DELETE i
FROM order_items i
JOIN (SELECT OrderId, ProductVariantId, MIN(Id) AS KeepId FROM order_items GROUP BY OrderId, ProductVariantId) AS d
    ON d.OrderId = i.OrderId AND d.ProductVariantId = i.ProductVariantId
WHERE i.Id <> d.KeepId;");
        }

        private static void DeductStockForPendingOrders(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
UPDATE s SET s.Quantity = s.Quantity - n.Needed
FROM stocks s
JOIN (
    SELECT o.BranchId, i.ProductVariantId, SUM(i.Quantity) AS Needed
    FROM orders o JOIN order_items i ON i.OrderId = o.Id
    WHERE o.Status = N'Pending'
    GROUP BY o.BranchId, i.ProductVariantId
) AS n ON n.BranchId = s.BranchId AND n.ProductVariantId = s.ProductVariantId;");
        }

        private static void DropOldColumns(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(name: "FK_stocks_products_ProductId", table: "stocks");
            migrationBuilder.DropForeignKey(name: "FK_cart_items_products_ProductId", table: "cart_items");
            migrationBuilder.DropForeignKey(name: "FK_order_items_products_ProductId", table: "order_items");

            migrationBuilder.DropIndex(name: "IX_stocks_ProductId_BranchId", table: "stocks");
            migrationBuilder.DropIndex(name: "IX_cart_items_ProductId", table: "cart_items");
            migrationBuilder.DropIndex(name: "IX_order_items_ProductId", table: "order_items");

            // Replaced by the unique indexes that start with the same column
            migrationBuilder.DropIndex(name: "IX_cart_items_CartId", table: "cart_items");
            migrationBuilder.DropIndex(name: "IX_order_items_OrderId", table: "order_items");

            migrationBuilder.DropColumn(name: "ProductId", table: "stocks");
            migrationBuilder.DropColumn(name: "ProductId", table: "cart_items");
            migrationBuilder.DropColumn(name: "ProductId", table: "order_items");
            migrationBuilder.DropColumn(name: "Price", table: "products");
        }

        private static void ChangeOrdersAndPayments(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "CustomerId",
                table: "orders",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(100)",
                oldMaxLength: 100);

            migrationBuilder.AlterColumn<string>(
                name: "ShippingAddress",
                table: "orders",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(300)",
                oldMaxLength: 300);

            migrationBuilder.AddColumn<int>(name: "EmployeeId", table: "orders", type: "int", nullable: true);

            // Left empty for payments made before this change: the real time was never recorded
            migrationBuilder.AddColumn<DateTime>(name: "PaidAt", table: "payments", type: "datetime2", nullable: true);

            migrationBuilder.Sql(@"
UPDATE payments SET PaymentMethod = CASE LTRIM(RTRIM(PaymentMethod))
    WHEN N'Cash on delivery' THEN N'Cash'
    WHEN N'Cash' THEN N'Cash'
    WHEN N'Card' THEN N'Card'
    WHEN N'Mobile banking' THEN N'MobileBanking'
    WHEN N'MobileBanking' THEN N'MobileBanking'
    WHEN N'bKash' THEN N'MobileBanking'
    WHEN N'Mobile Financial Service' THEN N'MobileBanking'
    ELSE N'BankTransfer'
END;");
        }

        private static void AddConstraints(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(name: "IX_product_variants_ProductId", table: "product_variants", column: "ProductId");
            migrationBuilder.CreateIndex(name: "IX_product_variants_SKU", table: "product_variants", column: "SKU", unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_stocks_ProductVariantId_BranchId",
                table: "stocks",
                columns: new[] { "ProductVariantId", "BranchId" },
                unique: true);

            migrationBuilder.CreateIndex(name: "IX_cart_items_ProductVariantId", table: "cart_items", column: "ProductVariantId");
            migrationBuilder.CreateIndex(
                name: "IX_cart_items_CartId_ProductVariantId",
                table: "cart_items",
                columns: new[] { "CartId", "ProductVariantId" },
                unique: true);

            migrationBuilder.CreateIndex(name: "IX_order_items_ProductVariantId", table: "order_items", column: "ProductVariantId");
            migrationBuilder.CreateIndex(
                name: "IX_order_items_OrderId_ProductVariantId",
                table: "order_items",
                columns: new[] { "OrderId", "ProductVariantId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_carts_CustomerId_Active",
                table: "carts",
                column: "CustomerId",
                unique: true,
                filter: "[Status] = N'Active'");

            migrationBuilder.CreateIndex(name: "IX_orders_EmployeeId", table: "orders", column: "EmployeeId");

            foreach (var table in new[] { "stocks", "cart_items", "order_items" })
            {
                migrationBuilder.AddForeignKey(
                    name: $"FK_{table}_product_variants_ProductVariantId",
                    table: table,
                    column: "ProductVariantId",
                    principalTable: "product_variants",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            }

            migrationBuilder.AddForeignKey(
                name: "FK_orders_employees_EmployeeId",
                table: "orders",
                column: "EmployeeId",
                principalTable: "employees",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }
    }
}
