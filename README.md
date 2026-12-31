<div align="center">

# 📱 Mobix

### Mobile showroom management, from the shelf to the doorstep

One system for online shopping, counter sales, branch stock and staff.

### 🌐 [mobix-kappa.vercel.app](https://mobix-kappa.vercel.app)

[![Live website](https://img.shields.io/website?url=https%3A%2F%2Fmobix-kappa.vercel.app&style=for-the-badge&label=Live%20website&up_message=online&down_message=offline)](https://mobix-kappa.vercel.app)
![.NET](https://img.shields.io/badge/.NET-10-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL_Server-EF_Core_10-CC2927?style=for-the-badge&logo=microsoftsqlserver&logoColor=white)

[Live website](#-live-website) · [About](#-about) · [Features](#-features) · [Architecture](#-architecture) · [Quick start](#-quick-start) · [API](#-api) · [Testing](#-testing)

</div>

---

## 🌐 Live website

**[Open Mobix](https://mobix-kappa.vercel.app)** and browse without an account:

| Page | What you can do |
|---|---|
| [Products](https://mobix-kappa.vercel.app/products) | Search, filter by brand or category, see prices and stock |
| [Branches](https://mobix-kappa.vercel.app/branches) | Find a showroom and its contact details |
| [Sign up](https://mobix-kappa.vercel.app/register) | Create a customer account to order |

The website runs on Vercel, and the API and SQL Server database on MonsterASP.NET. Changes to `mobix-ui` on `main` are published automatically; the API is uploaded by hand.

---

## 💡 About

A phone showroom has to answer simple questions all day. *Is the blue 256 GB model in stock? Which branch has it? Who sold it? Has it been paid for?* Mobix keeps those answers in one place.

- **Customers** browse phones, pick a colour and storage size, and order from a branch.
- **Sales staff** sell over the counter, process online orders, confirm payments and request refunds for their own branch.
- **Branch managers** also approve refunds and manage the catalogue, stock, employees, branches and company details.

### What makes it different from a basic shop demo

| Real-world problem | How Mobix handles it |
|---|---|
| One phone comes in many versions | Each **variant** (SKU, colour, RAM, storage) has its own price and stock |
| Two people buy the last unit | Stock is taken **when the order is placed**, inside a database transaction |
| An order is cancelled or rejected | Its stock goes back exactly once |
| A product is no longer sold | **Deactivating** it hides it from the shop and keeps its history |
| A browser can send any price | Prices and totals are **always calculated on the server** |
| Staff leave or change roles | Access is checked against the database on **every request** |

---

## ✨ Features

<table>
<tr>
<td width="33%" valign="top">

### 🛍️ Customer
- Register and sign in
- Search by name, brand and category
- Choose a variant
- Cart and checkout
- Order history and cancellation
- Payments
- Profile and password

</td>
<td width="33%" valign="top">

### 🧾 Sales staff
- In-store sales with printable receipts
- Online order processing
- Payment confirmation and refund requests
- View products, branch stock and low-stock list
- Own sales and overview

</td>
<td width="33%" valign="top">

### 🏢 Branch manager
- Everything sales staff can do
- Products, variants, brands and categories
- Stock levels
- Order cancellation and refund approval
- Employee accounts and designations
- Companies and branches
- Manager dashboard
- Monthly and annual reports with charts, CSV export and printing

</td>
</tr>
</table>

### Who can do what

| Action | Customer | Sales staff | Branch manager |
|---|:---:|:---:|:---:|
| Order online, cancel own pending order | ✅ | | |
| Record an in-store sale | | ✅ | ✅ |
| Move an order forward, mark a payment paid | | ✅ | ✅ |
| Request a refund | | ✅ | ✅ |
| Approve refunds, reject or cancel orders | | | ✅ |
| Change products, stock, employees and branches | | | ✅ |
| See branch reports | | | ✅ |

The API enforces these rules; the UI only hides what a role cannot use. Staff see orders, payments and stock for their own branch only.

---

## 🏗 Architecture

Three tiers on both sides. Each tier talks only to the one below it.

```mermaid
flowchart LR
    subgraph UI["Next.js UI · mobix-ui"]
        P[Pages and components] --> BS[Business services] --> R[API repositories]
    end
    subgraph API["ASP.NET Core"]
        C[API<br/>controllers, auth, errors] --> S[BLL<br/>rules, validation, DTOs] --> D[DAL<br/>EF Core, repositories]
    end
    R -- "/api/* with session cookie" --> C
    D --> DB[(SQL Server)]
```

The browser only talks to Next.js, which forwards `/api/*` to the API. The session cookie therefore stays on one origin.

### Life of an order

```mermaid
stateDiagram-v2
    [*] --> Pending: Online checkout
    [*] --> Delivered: In-store sale
    Pending --> Confirmed
    Pending --> Rejected
    Pending --> Cancelled
    Confirmed --> Processing
    Confirmed --> Cancelled
    Processing --> Shipped
    Shipped --> Delivered
    Delivered --> [*]
```

Customers can cancel only their own **pending** orders. A paid order has to be cancelled and refunded by the branch.

### Refunds and reports

- Sales staff send a **refund request** with a reason. A manager approves it, or rejects it with a note. Managers can also refund directly.
- A refunded payment no longer counts as sales.
- Once an order is delivered, a refunded amount cannot be paid again. Cash on delivery still works.
- Reports count a payment on the day it was paid, in Asia/Dhaka time.

### Data model

```mermaid
erDiagram
    Company ||--o{ Branch : has
    Branch ||--o{ Employee : employs
    Branch ||--o{ Stock : holds
    Brand ||--o{ Product : makes
    Category ||--o{ Product : groups
    Product ||--o{ ProductVariant : "comes in"
    ProductVariant ||--o{ Stock : "counted as"
    ApplicationUser ||--o{ Cart : owns
    Cart ||--o{ CartItem : contains
    ProductVariant ||--o{ CartItem : "added as"
    ApplicationUser |o--o{ Order : places
    Branch ||--o{ Order : fulfils
    Order ||--|{ OrderItem : contains
    ProductVariant ||--o{ OrderItem : "sold as"
    Order ||--o{ Payment : "paid by"
    Payment ||--o{ RefundRequest : "refunded through"
```

---

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion, Recharts, Lucide, React Toastify |
| Backend | ASP.NET Core (.NET 10), AutoMapper, session authentication |
| Data | Entity Framework Core 10, SQL Server 2017 or newer |
| Testing | xUnit, SQL Server LocalDB, Postman |

---

## 🚀 Quick start

**You need:** [.NET 10 SDK](https://dotnet.microsoft.com/download), [Node.js 20.9 or newer](https://nodejs.org) and SQL Server.

### 1. Clone

```bash
git clone https://github.com/roboXcode1/Mobix.git
cd Mobix
```

### 2. Connect a database

The connection string is not stored in this repository. Save your own:

```bash
dotnet user-secrets set "ConnectionStrings:AppDbContext" "<your connection string>" --project Mobix.csproj
```

On a server, use the environment variable `ConnectionStrings__AppDbContext` instead.

### 3. Create the tables

```bash
dotnet tool install --global dotnet-ef
dotnet ef database update --project Tier_X_App.DAL --startup-project Mobix.csproj
```

> [!WARNING]
> Upgrading an existing Mobix database? Back it up and read [API_CHANGES.md](API_CHANGES.md) first. The migration cannot be reverted.

### 4. Start the API

```bash
dotnet run --project Mobix.csproj --launch-profile http
```

It listens on `http://localhost:5274`.

### 5. Start the UI

In a second terminal:

```bash
cd mobix-ui
npm install
npm run dev
```

Open **http://localhost:3000**. On an empty database, go to **/setup** to add your company, first branch and first manager.

| UI setting | Purpose | Default |
|---|---|---|
| `API_URL` | Address of the API | `http://localhost:5274` |
| `NEXT_PUBLIC_SOCIAL_LOGIN_URL` | Address that starts Google and GitHub logins. Empty hides the buttons | `API_URL` on localhost, otherwise empty |

### 6. Google and GitHub login (optional)

Without keys the API still starts, and the buttons say the login isn't set up. Create the apps with these callback addresses:

| Provider | Where | Callback address |
|---|---|---|
| Google | [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → OAuth client ID → Web application | `http://localhost:5274/signin-google` |
| GitHub | [Developer settings](https://github.com/settings/developers) → New OAuth App | `http://localhost:5274/signin-github` |

Save the keys outside the repository, then restart the API:

```bash
dotnet user-secrets set "Authentication:Google:ClientId" "<client id>" --project Mobix.csproj
dotnet user-secrets set "Authentication:Google:ClientSecret" "<client secret>" --project Mobix.csproj
dotnet user-secrets set "Authentication:GitHub:ClientId" "<client id>" --project Mobix.csproj
dotnet user-secrets set "Authentication:GitHub:ClientSecret" "<client secret>" --project Mobix.csproj
```

`Frontend:Url` is where the API sends people afterwards (default `http://localhost:3000`).

> [!NOTE]
> The login opens the API directly, so the UI and API must share a host name, as they do on localhost. It does not work yet when they are on different domains.

---

## 🔌 API

| Resource | What it covers |
|---|---|
| `/api/Auth` | Register, login, logout, profile, password, Google and GitHub login |
| `/api/Company`, `/api/Branch`, `/api/Employee` | Organisation and staff |
| `/api/Brand`, `/api/Category` | Catalogue groups and search |
| `/api/Product`, `/api/ProductVariant` | Products, versions and prices |
| `/api/Stock` | Stock by branch and low-stock list |
| `/api/Cart`, `/api/Order`, `/api/Payment` | Shopping, in-store sales and payments |
| `/api/RefundRequest` | Refund requests and their approval |
| `/api/Dashboard` | Customer, sales employee and manager summaries |
| `/api/Report` | Monthly and annual branch reports for managers |

Errors are returned as `{ "message": "..." }`. Every endpoint, its access level and request body is listed in **[API_CHANGES.md](API_CHANGES.md)**.

---

## 🧪 Testing

### Automated tests

These need SQL Server LocalDB (Windows).

```bash
dotnet test Mobix.Tests
```

### Postman

1. Import [`postman/Mobix_Showroom_Management.postman_collection.json`](postman/Mobix_Showroom_Management.postman_collection.json).
2. On the **Variables** tab, set `managerEmail` and `managerPassword`.
3. Start the API and click **Run**.

It has 173 requests in numbered folders, including checks that the API refuses what it should.

> [!CAUTION]
> The collection creates test records in whichever database the API uses. Run it against a test database.

A shorter collection is in [`postman/Mobix.postman_collection.json`](postman/Mobix.postman_collection.json).

---

## 📂 Project structure

```text
Mobix/
├── Controllers/        API endpoints
├── Guard/              Session and role checks
├── Middleware/         Error handling
├── Tier_X_App.BLL/     Business rules, services, DTOs, mapping
├── Tier_X_App.DAL/     Entities, DbContext, repositories, migrations
├── Mobix.Tests/        Automated tests
├── mobix-ui/           Next.js frontend
└── postman/            API test collections
```

---

## 🔭 Before going to production

Mobix is ready to explore and build on. A public deployment still needs:

- **A payment gateway.** Payments are recorded, and staff confirm them by hand.
- **Secure cookies.** Require HTTPS for the session cookie in `Program.cs`.
- **A shared session store.** Sessions live in memory, so they reset on restart and do not span several servers.

---

<div align="center">

**Found a bug or have an idea?** [Open an issue](https://github.com/roboXcode1/Mobix/issues).

⭐ If Mobix helps you, consider giving it a star.

</div>
