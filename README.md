# StormTracker (TypeScript / React version)

  This is the **archived React + Express + TypeScript** implementation of StormTracker.
  It was split out of `CAPFlyingFun/StormTracker` to keep it separate from the live app.

  - **Live app:** the static PWA in `CAPFlyingFun/StormTracker/docs` (vanilla JS), served via GitHub Pages.
  - **This repo:** the older full-stack React + Express + Drizzle/PostgreSQL version (renders "StormTracker v1.50"). Not deployed.

  ## Run locally
  ```
  npm install
  npm run dev:server   # Express + Vite dev server on port 5000
  ```

  ## Stack
  React 18, Tailwind + shadcn/ui, Wouter, React Query (client/) · Express + Drizzle ORM + PostgreSQL (server/) · shared Zod schemas (shared/).
  