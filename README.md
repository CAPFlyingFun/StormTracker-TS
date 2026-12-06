# StormTracker (TypeScript / React full-stack version)

This is the **React + Express + TypeScript** implementation of StormTracker,
split out of `CAPFlyingFun/StormTracker` to keep it separate from the live app.

- **Live app:** the static PWA in `CAPFlyingFun/StormTracker/docs` (vanilla JS), served via GitHub Pages.
- **This repo:** the full-stack React + Express + Drizzle/PostgreSQL version ("StormTracker v1.50").
  The Pages workflow publishes only a frontend preview; the radar, storm and alert
  features need the Express server below.
- **`recovery/pre-html-2026-03-17/`:** historical snapshot from just before the
  static-site import, kept for reference. It is not built or run by the commands below.

## Requirements

- Node.js **20.19+** or **22.12+** (Vite 7)
- A **new or empty** PostgreSQL database (local, self-hosted, or Neon)

## Start it (development)

```sh
npm ci
cp .env.example .env          # then set DATABASE_URL (and DATABASE_DRIVER if needed)
npm run db:push               # creates the tables in THAT database — use a fresh one
npm run dev                   # Express API + Vite dev middleware on http://localhost:5000
```

`npm run dev` starts the Express server with Vite in middleware mode, so the React
app and every `/api/*` route are served together from one port (`PORT`, default 5000).

## Production build

```sh
npm run build                 # client -> dist/public, server -> dist/index.js
npm start                     # serves the built client and the API from one port
```

## Database

- `DATABASE_URL` is required; the server checks the connection before serving.
- `DATABASE_DRIVER` picks the adapter: `neon` (Neon serverless HTTP — the original
  adapter) or `pg` (node-postgres, for local/self-hosted Postgres). Left blank, a
  `*.neon.tech` host uses `neon` and anything else uses `pg`.
- `npm run db:push` applies `shared/schema.ts` with drizzle-kit. **Point it only at
  a new or empty database** unless you have reviewed the changes it will make;
  there is no migrations folder.
- The server reads `./.env` at startup; real environment variables take precedence.
  Never commit `.env`.

## Other scripts

| Script | What it does |
| --- | --- |
| `npm run dev:client` | Vite only (no API) — frontend work against another server |
| `npm run build:client` | Frontend-only build (used by the Pages preview workflow) |
| `npm run check` | TypeScript check (the codebase still has historical type errors) |

## External services

| Feature | Service | Key needed |
| --- | --- | --- |
| NWS alerts | api.weather.gov | no |
| NEXRAD radar tiles | mesonet.agron.iastate.edu | no |
| RainViewer radar + storm detection | api.rainviewer.com / tilecache.rainviewer.com | no |
| Geocoding | Nominatim (OpenStreetMap) | no |
| Winds aloft / forecasts | Open-Meteo | no |
| MinuteCast, extra forecasts | AccuWeather, OpenWeather, WeatherAPI, Visual Crossing, CheckWX, OpenCage | yes (optional) |
| AI assistant | OpenAI | `OPENAI_API_KEY` (optional) |
| Alert e-mail/SMS | SendGrid / Brevo / Mailgun / SMTP | one provider (optional) |

When an upstream service fails, the API answers with an error status (502) and
the UI says the check could not be completed — it does not show an empty list
as an all-clear.

## Stack

React 18, Tailwind + shadcn/ui, Wouter, React Query (client/) · Express + Drizzle ORM + PostgreSQL (server/) · shared Zod schemas (shared/).
