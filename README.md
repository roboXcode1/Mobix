# Mobix


Mobile showroom management: an ASP.NET Core API in three tiers (API, BLL, DAL) with a Next.js UI in `mobix-ui`.

## Set the database connection

The connection string is not in this repo. Store your own on your computer:

```
dotnet user-secrets set "ConnectionStrings:AppDbContext" "<your connection string>" --project Mobix.csproj
```

On a server, set the environment variable `ConnectionStrings__AppDbContext` instead.

## Run

```
dotnet run --project Mobix.csproj --launch-profile http
```

Then start the UI: see [mobix-ui/README.md](mobix-ui/README.md).
