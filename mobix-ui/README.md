# Mobix UI

Next.js front end for the Mobix API.

## Run it

1. Start the API from the repo root: `dotnet run --project Mobix.csproj --launch-profile http` (http://localhost:5274)
2. In this folder: `npm install`, then `npm run dev`, and open http://localhost:3000

On an empty database, open `/setup` to add the company, first branch and first manager.

## Three tiers

| Tier | Folder | Job |
|---|---|---|
| Presentation | `src/app`, `src/components` | Pages, forms, layout |
| Business | `src/business` | Rules, validation and services |
| Data access | `src/data` | Repositories that call the API |

Each tier only uses the one below it. ESLint (`npm run lint`) fails if a page imports from `src/data`.

## Settings

Set these as environment variables or in `.env.local`:

- `API_URL`: address of the API. Default `http://localhost:5274`. Read at build time for `npm start`.
- `NEXT_PUBLIC_CURRENCY`: currency code for prices, such as `BDT`. Default `USD`.
