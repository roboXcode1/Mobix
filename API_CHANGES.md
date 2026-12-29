# Mobix API: product variants and sales update

## Migration

**Not yet run on your database.** Review `Tier_X_App.DAL/Migrations/20261229182329_ProductVariantsAndSalesChanges.cs` first.

1. **Back up the database.** The migration cannot be reverted; restoring the backup is the way back.
2. Stop the running API and any other app using the database.
3. Check which database you are pointing at. In Development, user secrets override `appsettings.json`.
4. Run:

```
dotnet ef database update --project Tier_X_App.DAL --startup-project Mobix.csproj
```

To target a specific database, add `--connection "<connection string>"`.

To read the SQL first:

```
dotnet ef migrations script 20261217185401_Initial 20261229182329_ProductVariantsAndSalesChanges --project Tier_X_App.DAL --startup-project Mobix.csproj -o migration.sql
```

Use `database update` to apply it, not that script: run by hand, a failed check would not stop the later batches. The checks need SQL Server 2017 or newer.

### What it does, in order

| Step | Detail |
|---|---|
| Checks | Stops, changing nothing, on unknown payment methods, roles or statuses; duplicate order rows with different prices; or Pending orders without enough stock |
| Brands | Renames `phone_brands` to `brands` and `PhoneBrandId` to `BrandId` in place |
| Variants | One per product: SKU `P{ProductId}-DEFAULT`, color `Default`, the product's price |
| Moves | Stock, cart items and order items point to that variant |
| Duplicates | Several active carts: items move to the oldest, others become `Completed`. Repeated cart items are added up (max 1,000). Repeated order items are added up |
| Pending orders | Their quantities are deducted from stock, because orders now take stock when created |
| Cleanup | Drops the old `ProductId` columns and `products.Price` |
| Other | `orders.CustomerId` and `ShippingAddress` become nullable; adds `orders.EmployeeId` and `payments.PaidAt` (empty for old payments); renames payment methods |

## Configuration

`appsettings.json` has a new section. Add your frontend's address there:

```json
"Cors": { "AllowedOrigins": [ "http://localhost:3000" ] }
```

Login still uses a session cookie (`SameSite=Lax`). A frontend on a different *site* (not just a different port) would need that setting changed.

## Endpoints

Access: **Public**, **Signed in**, **Customer**, **Employee**, **Manager** (Branch Manager). Errors are `{ "message": "..." }`; request validation errors keep ASP.NET's `{ "errors": { } }` shape.

### Auth

| Method and path | Access | Body | Success |
|---|---|---|---|
| POST /api/Auth/register | Public | `{"name":"Rana","email":"rana@example.com","password":"secret1","phone":"0170"}` | 201 `{message,user}` |
| POST /api/Auth/login | Public | `{"email":"rana@example.com","password":"secret1"}` | 200 `{message,user}` |
| POST /api/Auth/logout | Signed in | | 204 |
| GET /api/Auth/me | Signed in | | 200 |
| PATCH /api/Auth/profile | Signed in | `{"name":"Rana K","phone":"0171"}` | 204 |
| PATCH /api/Auth/change-password | Signed in | `{"currentPassword":"secret1","newPassword":"secret2"}` | 204 |

### Company, Branch, Employee

| Method and path | Access | Body | Success |
|---|---|---|---|
| GET /api/Company, /api/Company/{id} | Public | | 200 |
| POST /api/Company | First one public, then Manager | `{"name":"Mobix","address":"Road 1","phone":"0100","email":"info@mobix.test"}` | 201 |
| PATCH, DELETE /api/Company/{id} | Manager | same as create | 204 |
| GET /api/Branch, /api/Branch/{id}, /api/Branch/company/{companyId} | Public | | 200 |
| POST /api/Branch | First one public, then Manager | `{"name":"Main","address":"Road 1","phone":"0100","companyId":1}` | 201 |
| PATCH, DELETE /api/Branch/{id} | Manager | same as create | 204 |
| POST /api/Employee/bootstrap-manager | Public, only while no employee exists | `{"name":"Manager","email":"m@mobix.test","password":"secret1","branchId":1}` | 201 |
| GET /api/Employee/me | Employee | | 200 |
| GET /api/Employee, /api/Employee/{id} | Manager | | 200 |
| POST /api/Employee | Manager | `{"name":"Sam","email":"sam@mobix.test","password":"secret1","phone":null,"designation":"Sales Employee"}` | 201 |
| PATCH /api/Employee/{id}/designation | Manager | `{"designation":"Senior Sales"}` | 204 |
| DELETE /api/Employee/{id} | Manager | | 204 |

### Brand, Category

| Method and path | Access | Body | Success |
|---|---|---|---|
| GET /api/Brand, /api/Brand/{id}, /api/Brand/search?keyword= | Public | | 200 |
| POST /api/Brand | Employee | `{"name":"Samsung"}` | 201 |
| PATCH, DELETE /api/Brand/{id} | Employee | `{"name":"Samsung"}` | 204 |

`/api/Category` has the same five operations.

### Product and ProductVariant

| Method and path | Access | Success |
|---|---|---|
| GET /api/Product, /api/Product/{id} | Public | 200 |
| GET /api/Product/search?keyword=&brandId=&categoryId= | Public | 200 |
| POST /api/Product | Employee | 201 |
| PATCH, DELETE /api/Product/{id} | Employee | 204 |
| GET /api/ProductVariant?productId=, /api/ProductVariant/{id} | Public | 200 |
| POST /api/ProductVariant | Employee | 201 |
| PATCH, DELETE /api/ProductVariant/{id} | Employee | 204 |

```jsonc
// POST /api/Product  (at least one variant)
{ "name": "Galaxy A55", "model": "SM-A556", "description": "6.6 inch", "imageUrl": null,
  "brandId": 1, "categoryId": 1,
  "variants": [ { "sku": "A55-BLK-8-128", "color": "Black", "ram": "8GB", "storage": "128GB", "price": 42999 } ] }

// PATCH /api/Product/{id}  (no price or variants here)
{ "name": "Galaxy A55", "model": "SM-A556", "description": "6.6 inch", "imageUrl": null, "brandId": 1, "categoryId": 1 }

// POST /api/ProductVariant  (PATCH takes the same fields without productId)
{ "productId": 1, "sku": "A55-BLU-8-256", "color": "Blue", "ram": "8GB", "storage": "256GB", "price": 46999 }

// Response of GET /api/Product/{id}
{ "id": 1, "name": "Galaxy A55", "model": "SM-A556", "description": "6.6 inch", "imageUrl": null,
  "brandId": 1, "brandName": "Samsung", "categoryId": 1, "categoryName": "Phones",
  "minPrice": 42999, "maxPrice": 46999, "totalAvailableStock": 7, "isAvailable": true,
  "variants": [ { "id": 1, "productId": 1, "productName": "Galaxy A55", "sku": "A55-BLK-8-128",
    "color": "Black", "ram": "8GB", "storage": "128GB", "price": 42999, "totalAvailableStock": 7,
    "stocks": [ { "branchId": 1, "branchName": "Main", "quantity": 7 } ] } ] }
```

### Stock

| Method and path | Access | Body | Success |
|---|---|---|---|
| GET /api/Stock, /api/Stock/low-stock?threshold=5 | Employee (own branch) | | 200 |
| GET /api/Stock/product/{productId} | Public | | 200 |
| POST /api/Stock (adds to the branch's quantity) | Employee | `{"productVariantId":1,"quantity":10}` | 200 |
| PATCH /api/Stock/{id} (sets the quantity) | Employee | `{"quantity":8}` | 204 |

### Cart

| Method and path | Access | Body | Success |
|---|---|---|---|
| GET /api/Cart | Customer | | 200 |
| POST /api/Cart/items | Customer | `{"productVariantId":1,"quantity":2}` | 200 cart |
| PATCH /api/Cart/items/{id} | Customer | `{"quantity":3}` | 204 |
| DELETE /api/Cart/items/{id}, /api/Cart/clear | Customer | | 204 |

### Order

| Method and path | Access | Body | Success |
|---|---|---|---|
| POST /api/Order/checkout | Customer | `{"branchId":1,"shippingAddress":"12 Lake Road"}` | 201 |
| POST /api/Order/in-store | Employee | `{"items":[{"productVariantId":1,"quantity":1}]}` (optional: `branchId`, `customerId`, `shippingAddress`) | 201 |
| GET /api/Order/my-orders | Customer | | 200 |
| GET /api/Order/branch-orders | Employee | | 200 |
| GET /api/Order/{id} | Owner or branch staff | | 200 |
| PATCH /api/Order/{id}/status | Employee | `{"status":"Confirmed"}` | 204 |
| PATCH /api/Order/{id}/cancel | Customer (Pending only) | | 204 |

Statuses: Pending → Confirmed, Rejected or Cancelled; Confirmed → Processing or Cancelled; Processing → Shipped; Shipped → Delivered. In-store sales are created as Delivered.

### Payment

| Method and path | Access | Body | Success |
|---|---|---|---|
| POST /api/Payment | Owner or branch staff | `{"orderId":5,"paymentMethod":"Card","transactionId":"TX-1","amount":500}` | 201 |
| GET /api/Payment/my-payments | Customer | | 200 |
| GET /api/Payment/branch-payments | Employee | | 200 |
| GET /api/Payment/order/{orderId} | Owner or branch staff | | 200 |
| PATCH /api/Payment/{id}/status | Employee | `{"status":"Paid"}` | 204 |

Methods: `Cash`, `Card`, `MobileBanking`, `BankTransfer`. All but `Cash` need `transactionId`. `amount` is optional and defaults to the unpaid rest. A new payment is Pending until staff mark it Paid.

### Dashboard

`GET /api/Dashboard/customer` (Customer), `/employee` (Employee), `/branch-manager` (Manager): 200.

`GET /WeatherForecast` is the unchanged .NET sample.

## Breaking changes for the frontend

1. **Price and stock are per variant.** Products have no `price`; use `minPrice`, `maxPrice` and `variants[]`.
2. **`phoneBrandId` and `phoneBrandName` are now `brandId` and `brandName`; `/api/PhoneBrand` is `/api/Brand`.**
3. **Cart and stock requests take `productVariantId`, not `productId`.** Cart, order and stock responses add `productVariantId`, `sku`, `color`, `ram`, `storage`.
4. **Creating a product requires `variants`;** updating one no longer takes a price.
5. **PATCH, DELETE and logout return 204 with no body.** Code that parses JSON or reads `message` will fail.
6. **Register, bootstrap-manager and payment creation return 201.**
7. **Rule conflicts return 409 instead of 400** (stock, duplicates, wrong status, in use).
8. **A wrong current password returns 400,** not 401.
9. **Payment methods are renamed.** "Cash on delivery" → `Cash`, "Mobile banking", "bKash" and "Mobile Financial Service" → `MobileBanking`, "Bank transfer" → `BankTransfer`.
10. **Orders can have `customerId` and `shippingAddress` as `null`;** they add `employeeId`, `employeeName`. Payments add `paidAt`.
11. **Stock is taken when the order is created,** not when staff confirm it.
12. **After checkout the old cart is `Completed`;** the next `GET /api/Cart` returns a new one.

## Changed files

**DAL (`Tier_X_App.DAL`)**
- Added: `Model/Brand.cs`, `Model/ProductVariant.cs`, `Model/Enums.cs`, `EF/DataConflictException.cs`, `EF/Configurations/` (3 files), `Repositories/` Brand and ProductVariant (4 files), the migration and its designer file
- Changed: the other models except Branch, Category and Company; `EF/AppDbContext.cs`; `DependencyInjection.cs`; the ApplicationUser, Cart, CartItem, Order, Payment, Product and Stock repositories; the model snapshot
- Removed: `Model/PhoneBrand.cs`, the PhoneBrand and OrderItem repositories, `Class1.cs`

**BLL (`Tier_X_App.BLL`)**
- Added: `DTOs/` (moved from the API, plus `DashboardDtos.cs`), `Mapping/MobixProfile.cs`, `Exceptions/`, Brand, ProductVariant and Dashboard services, `Access.cs`, `EnumText.cs`, `VariantRules.cs`
- Changed: all other services and interfaces, `DependencyInjection.cs`
- Removed: PhoneBrand service, `Class1.cs`

**API**
- Added: `Controllers/ProductVariantController.cs`, `Middleware/ExceptionMiddleware.cs`
- Changed: all other controllers (`PhoneBrandController` → `BrandController`; not `WeatherForecastController`), `Guard/SessionGuard.cs`, `Program.cs`, `appsettings.json`, `Mobix.csproj`, `Mobix.slnx`
- Removed: `DTOs/`, `Mapper/`

**Tests and tools:** new `Mobix.Tests/`; updated `postman/Mobix.postman_collection.json`.
