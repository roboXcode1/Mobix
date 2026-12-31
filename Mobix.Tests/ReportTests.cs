using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Tier_X_App.DAL.EF;
using Tier_X_App.DAL.Model;
using Xunit;

namespace Mobix.Tests
{
    // Every test keeps to its own year, because they share one branch
    public class ReportTests : IClassFixture<ApiFixture>
    {
        private readonly ApiFixture _api;

        public ReportTests(ApiFixture api)
        {
            _api = api;
        }

        private static DateTime Utc(int year, int month, int day, int hour = 6, int minute = 0) => new(year, month, day, hour, minute, 0, DateTimeKind.Utc);

        private Task<JsonElement> Monthly(int year, int month, HttpClient? client = null) =>
            (client ?? _api.Manager).GetFromJsonAsync<JsonElement>($"/api/Report?period=monthly&year={year}&month={month}");

        private Task<JsonElement> Annual(int year) =>
            _api.Manager.GetFromJsonAsync<JsonElement>($"/api/Report?period=annual&year={year}");

        private async Task Change(Func<AppDbContext, Task> change)
        {
            using var scope = _api.Services.CreateScope();
            await change(scope.ServiceProvider.GetRequiredService<AppDbContext>());
        }

        private async Task<(int ProductId, int VariantId)> Variant(decimal price, int stock = 100)
        {
            var (productId, variantId, _) = await _api.NewVariant(price, stock);
            return (productId, variantId);
        }

        // A counter sale moved to the given dates. No payment date = the date was never recorded.
        private async Task<int> Sale(int variantId, int quantity, DateTime ordered, DateTime? paid, string method = "Cash", HttpClient? seller = null,
            PaymentStatus status = PaymentStatus.Paid, OrderStatus orderStatus = OrderStatus.Delivered)
        {
            var id = (await ApiFixture.Created(seller ?? _api.Manager, "/api/Order/in-store", new
            {
                items = new[] { new { productVariantId = variantId, quantity } },
                paymentMethod = method,
                transactionId = method == "Cash" ? null : Guid.NewGuid().ToString("N")
            })).GetProperty("id").GetInt32();

            await Change(async db =>
            {
                await db.Orders.Where(o => o.Id == id).ExecuteUpdateAsync(u => u.SetProperty(o => o.OrderDate, ordered).SetProperty(o => o.Status, orderStatus));
                await db.Payments.Where(p => p.OrderId == id).ExecuteUpdateAsync(u => u.SetProperty(p => p.PaidAt, paid).SetProperty(p => p.Status, status));
            });
            return id;
        }

        private static decimal Sum(JsonElement list, string name) => list.EnumerateArray().Sum(x => x.GetProperty(name).GetDecimal());

        // Cards, table and charts all come to the same totals
        private static void AssertAgrees(JsonElement report, bool onlyWholePayments = true)
        {
            var totals = report.GetProperty("totals");
            var rows = report.GetProperty("rows");
            foreach (var name in new[] { "orders", "paidOrders", "unitsSold", "netSales", "refunds", "cancelledOrders" })
                Assert.Equal(totals.GetProperty(name).GetDecimal(), Sum(rows, name));

            var netSales = totals.GetProperty("netSales").GetDecimal();
            Assert.Equal(netSales, Sum(report.GetProperty("paymentMethods"), "amount"));
            Assert.Equal(totals.GetProperty("orders").GetDecimal(), Sum(report.GetProperty("orderStatuses"), "orders"));
            Assert.Equal(totals.GetProperty("unitsSold").GetDecimal(), Sum(report.GetProperty("categories"), "unitsSold"));
            if (onlyWholePayments)
                Assert.Equal(netSales, Sum(report.GetProperty("categories"), "sales"));
        }

        [Fact]
        public async Task A_period_without_sales_is_all_zeros()
        {
            var month = await Monthly(2024, 2);
            Assert.Equal(29, month.GetProperty("rows").GetArrayLength());
            Assert.Equal(31, month.GetProperty("previousNetSales").GetArrayLength());
            Assert.Equal(0, month.GetProperty("totals").GetProperty("netSales").GetDecimal());
            Assert.All(new[] { "netSales", "paidOrders", "unitsSold", "averageOrderValue", "refunds", "cancelledOrders" },
                name => Assert.Equal(JsonValueKind.Null, month.GetProperty("changes").GetProperty(name).ValueKind));
            Assert.Equal(JsonValueKind.Null, month.GetProperty("totals").GetProperty("averageOrderValue").ValueKind);
            Assert.Empty(month.GetProperty("insights").EnumerateArray());
            Assert.Empty(month.GetProperty("topProducts").EnumerateArray());
            AssertAgrees(month);

            Assert.Equal(12, (await Annual(2024)).GetProperty("rows").GetArrayLength());
        }

        [Fact]
        public async Task Sales_refunds_and_cancelled_orders_are_kept_apart()
        {
            var (cheap, cheapVariant) = await Variant(100);
            var (dear, dearVariant) = await Variant(142_000);
            await Sale(cheapVariant, 1, Utc(2022, 4, 10), Utc(2022, 4, 10));
            await Sale(cheapVariant, 3, Utc(2022, 5, 3), Utc(2022, 5, 3));
            await Sale(dearVariant, 1, Utc(2022, 5, 9), Utc(2022, 5, 9), "MobileBanking");
            await Sale(dearVariant, 2, Utc(2022, 5, 12), Utc(2022, 5, 12), status: PaymentStatus.Refunded);
            await Sale(cheapVariant, 5, Utc(2022, 5, 20), null, status: PaymentStatus.Cancelled, orderStatus: OrderStatus.Cancelled);

            // A new price must not change what was sold before
            await Change(db => db.ProductVariants.Where(v => v.Id == cheapVariant).ExecuteUpdateAsync(u => u.SetProperty(v => v.Price, 999)));

            var report = await Monthly(2022, 5);
            AssertAgrees(report);
            var totals = report.GetProperty("totals");
            Assert.Equal(142_300, totals.GetProperty("netSales").GetDecimal());
            Assert.Equal(284_000, totals.GetProperty("refunds").GetDecimal());
            Assert.Equal(4, totals.GetProperty("orders").GetInt32());
            Assert.Equal(2, totals.GetProperty("paidOrders").GetInt32());
            Assert.Equal(4, totals.GetProperty("unitsSold").GetInt32());
            Assert.Equal(1, totals.GetProperty("cancelledOrders").GetInt32());
            Assert.Equal(71_150, totals.GetProperty("averageOrderValue").GetDecimal());
            Assert.Equal(300, report.GetProperty("changes").GetProperty("unitsSold").GetDecimal());

            var top = report.GetProperty("topProducts");
            Assert.Equal([dear, cheap], top.EnumerateArray().Select(p => p.GetProperty("productId").GetInt32()));
            Assert.Equal(300, top[1].GetProperty("sales").GetDecimal());
            Assert.Equal("MobileBanking", report.GetProperty("paymentMethods")[0].GetProperty("method").GetString());

            var insights = report.GetProperty("insights").EnumerateArray().Select(i => i.GetString()!).ToList();
            Assert.Equal(5, insights.Count);
            Assert.Equal("Net sales are 142,200% higher than in April 2022 (\u09F3100).", insights[0]);
            Assert.Equal("The best day was May 9, with \u09F3142,000 in net sales.", insights[1]);
            Assert.EndsWith(": 1 unit sold for \u09F3142,000.", insights[2]);
            Assert.Equal("\u09F3284,000 was refunded, 66.6% of the money taken.", insights[3]);

            var year = await Annual(2022);
            AssertAgrees(year);
            Assert.Equal(142_400, year.GetProperty("totals").GetProperty("netSales").GetDecimal());
            Assert.Equal(142_300, year.GetProperty("rows")[4].GetProperty("netSales").GetDecimal());
            Assert.Equal("2022-05-31", year.GetProperty("rows")[4].GetProperty("end").GetString());
        }

        [Fact]
        public async Task A_missing_payment_date_falls_back_to_the_order_date_and_is_counted()
        {
            var (_, variantId) = await Variant(50);
            await Sale(variantId, 1, Utc(2021, 3, 7), null);
            await Sale(variantId, 1, Utc(2021, 3, 8), null, status: PaymentStatus.Refunded);
            // Ordered in March but paid in April
            await Sale(variantId, 2, Utc(2021, 3, 30), Utc(2021, 4, 2));

            var march = await Monthly(2021, 3);
            AssertAgrees(march);
            Assert.Equal(2, march.GetProperty("paymentsWithoutDate").GetInt32());
            Assert.Equal(50, march.GetProperty("rows")[6].GetProperty("netSales").GetDecimal());
            Assert.Equal(50, march.GetProperty("rows")[7].GetProperty("refunds").GetDecimal());
            Assert.Equal(3, march.GetProperty("totals").GetProperty("orders").GetInt32());

            var april = await Monthly(2021, 4);
            AssertAgrees(april);
            Assert.Equal(0, april.GetProperty("paymentsWithoutDate").GetInt32());
            Assert.Equal(100, april.GetProperty("rows")[1].GetProperty("netSales").GetDecimal());
            Assert.Equal(0, april.GetProperty("totals").GetProperty("orders").GetInt32());
        }

        [Fact]
        public async Task Midnight_in_Dhaka_divides_months_and_years()
        {
            var (_, variantId) = await Variant(10);
            // 23:59 on 31 January in Dhaka, and one minute later
            await Sale(variantId, 1, Utc(2020, 1, 31, 17, 59), Utc(2020, 1, 31, 17, 59));
            await Sale(variantId, 2, Utc(2020, 1, 31, 18), Utc(2020, 1, 31, 18));
            // Already New Year in Dhaka
            await Sale(variantId, 4, Utc(2019, 12, 31, 18), Utc(2019, 12, 31, 18));

            var january = await Monthly(2020, 1);
            AssertAgrees(january);
            Assert.Equal(50, january.GetProperty("totals").GetProperty("netSales").GetDecimal());
            Assert.Equal(40, january.GetProperty("rows")[0].GetProperty("netSales").GetDecimal());
            Assert.Equal(10, january.GetProperty("rows")[30].GetProperty("netSales").GetDecimal());
            Assert.Equal(1, january.GetProperty("rows")[30].GetProperty("orders").GetInt32());

            Assert.Equal(20, (await Monthly(2020, 2)).GetProperty("rows")[0].GetProperty("netSales").GetDecimal());
            Assert.Equal(0, (await Annual(2019)).GetProperty("totals").GetProperty("orders").GetInt32());
            Assert.Equal(70, (await Annual(2020)).GetProperty("totals").GetProperty("netSales").GetDecimal());
        }

        [Fact]
        public async Task Part_payments_count_as_sales_but_the_order_only_once_it_is_covered()
        {
            var (_, variantId) = await Variant(100);
            var id = await Sale(variantId, 1, Utc(2018, 6, 1), Utc(2018, 6, 1));
            await Change(async db =>
            {
                await db.Payments.Where(p => p.OrderId == id).ExecuteUpdateAsync(u => u.SetProperty(p => p.Amount, 40));
                db.Payments.Add(new Payment { OrderId = id, Amount = 60, Status = PaymentStatus.Paid, PaidAt = Utc(2018, 7, 2) });
                await db.SaveChangesAsync();
            });

            var june = await Monthly(2018, 6);
            AssertAgrees(june, onlyWholePayments: false);
            Assert.Equal(40, june.GetProperty("totals").GetProperty("netSales").GetDecimal());
            Assert.Equal(0, june.GetProperty("totals").GetProperty("paidOrders").GetInt32());

            var july = await Monthly(2018, 7);
            Assert.Equal(60, july.GetProperty("totals").GetProperty("netSales").GetDecimal());
            Assert.Equal(1, july.GetProperty("totals").GetProperty("paidOrders").GetInt32());
            Assert.Equal(100, july.GetProperty("totals").GetProperty("averageOrderValue").GetDecimal());
        }

        [Fact]
        public async Task Low_stock_and_unrefunded_cancelled_orders_are_pointed_out()
        {
            var (_, variantId) = await Variant(10, stock: 5);
            await Sale(variantId, 3, Utc(2017, 8, 1), Utc(2017, 8, 1));
            await Sale(variantId, 1, Utc(2017, 8, 2), Utc(2017, 8, 2), orderStatus: OrderStatus.Cancelled);

            var report = await Monthly(2017, 8);
            Assert.Equal(1, report.GetProperty("paidOnClosedOrders").GetInt32());
            Assert.Equal(10, report.GetProperty("paidOnClosedOrdersAmount").GetDecimal());
            Assert.Contains(report.GetProperty("insights").EnumerateArray(), i => i.GetString()!.EndsWith("(Black, 8GB RAM, 128GB) sold 4 units and now has only 1 left."));
        }

        [Fact]
        public async Task Only_managers_get_a_report_and_only_of_their_own_branch()
        {
            const string url = "/api/Report?period=monthly&year=2016&month=9";
            var (seller, _) = await _api.NewEmployee("Sales Employee");
            var (customer, _) = await _api.NewCustomer();
            var (otherManager, _) = await _api.NewEmployee("Branch Manager", otherBranch: true);
            var (_, variantId) = await Variant(10);
            await Sale(variantId, 1, Utc(2016, 9, 5), Utc(2016, 9, 5));

            Assert.Equal(HttpStatusCode.Unauthorized, (await _api.CreateClient().GetAsync(url)).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await seller.GetAsync(url)).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await customer.GetAsync(url)).StatusCode);

            Assert.Equal(10, (await Monthly(2016, 9)).GetProperty("totals").GetProperty("netSales").GetDecimal());
            // Asking for another branch changes nothing
            foreach (var asked in new[] { url, $"{url}&branchId={_api.BranchId}" })
            {
                var other = await otherManager.GetFromJsonAsync<JsonElement>(asked);
                Assert.Equal(0, other.GetProperty("totals").GetProperty("orders").GetInt32());
                Assert.Equal(0, other.GetProperty("totals").GetProperty("netSales").GetDecimal());
            }
        }

        [Fact]
        public async Task Wrong_periods_are_refused_with_a_reason()
        {
            var next = DateTime.UtcNow.AddHours(6).AddMonths(1);
            foreach (var query in new[]
            {
                "", "period=weekly&year=2025", "period=annual", "period=annual&year=1999", $"period=annual&year={DateTime.UtcNow.Year + 2}", "period=annual&year=abc",
                "period=monthly&year=2025", "period=monthly&year=2025&month=0", "period=monthly&year=2025&month=13",
                $"period=monthly&year={next.Year}&month={next.Month}"
            })
            {
                var response = await _api.Manager.GetAsync($"/api/Report?{query}");
                Assert.True(response.StatusCode == HttpStatusCode.BadRequest, $"{query} gave {(int)response.StatusCode}");
            }
            Assert.Contains("Month must be between 1 and 12", await (await _api.Manager.GetAsync("/api/Report?period=monthly&year=2025&month=13")).Content.ReadAsStringAsync());
        }

        [Fact]
        public async Task Every_newly_paid_payment_gets_its_date()
        {
            var (_, variantId) = await Variant(10);
            var now = DateTime.UtcNow.AddHours(6);
            var before = (await Monthly(now.Year, now.Month)).GetProperty("totals").GetProperty("netSales").GetDecimal();

            // At the counter
            var sale = await ApiFixture.Created(_api.Manager, "/api/Order/in-store",
                new { items = new[] { new { productVariantId = variantId, quantity = 1 } }, paymentMethod = "Cash" });
            Assert.NotEqual(JsonValueKind.Null, sale.GetProperty("payments")[0].GetProperty("paidAt").ValueKind);

            // Confirmed by staff, and saved by code that forgets the date
            var unpaid = await ApiFixture.Created(_api.Manager, "/api/Order/in-store", new { items = new[] { new { productVariantId = variantId, quantity = 2 } } });
            var orderId = unpaid.GetProperty("id").GetInt32();
            using var scope = _api.Services.CreateScope();
            var payments = scope.ServiceProvider.GetRequiredService<Tier_X_App.DAL.Repositories.IPaymentRepository>();
            var pending = new Payment { OrderId = orderId, Amount = 15 };
            await payments.CreatePayment(pending);
            Assert.Null(pending.PaidAt);
            await payments.TryChangeStatus(pending.Id, PaymentStatus.Pending, PaymentStatus.Paid, null);
            await payments.CreatePayment(new Payment { OrderId = orderId, Amount = 5, Status = PaymentStatus.Paid });

            Assert.All(await payments.GetPaymentsByOrderId(orderId), p => Assert.NotNull(p.PaidAt));
            Assert.Equal(before + 30, (await Monthly(now.Year, now.Month)).GetProperty("totals").GetProperty("netSales").GetDecimal());
        }
    }
}
