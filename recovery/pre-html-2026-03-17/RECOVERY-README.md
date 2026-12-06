# StormTracker TypeScript recovery copy

This is an isolated copy of the last full-stack TypeScript snapshot immediately
before the HTML/static-site import. The current StormTracker project and the
separate `CAPFlyingFun/StormTracker-TS` repository were not edited.

## Snapshot identification

- Source commit: `e3df2663975811a2f0961d47e347adc626cda59b`
- Commit date: March 17, 2026, 21:44:57 UTC
- Commit subject: “Update database schema and scripts for improved data handling and stability”
- The first Git commit importing the static-site build follows at
  `8f64aebb` on March 17, 2026, 21:55:17 UTC. This copy is the parent snapshot
  immediately before that transition.
- This was identified from Git commit ancestry and the files present at that
  commit (React/TypeScript client, Express server, shared Drizzle schema,
  dependency lockfile, and Replit run config). No Replit checkpoint was
  available in the project history used for this recovery.

## Compare with `CAPFlyingFun/StormTracker-TS`

The comparison was made against its `main` branch at commit
`aebc99a0ee1d299ae1089b0a92c404bcde5f1ec1` (December 5, 2026, 22:36 CST).

Meaningful changes in the newer repository include:

- Added API-key settings and personal-weather-station components, plus
  cross-device sync endpoints and a `sync_profiles` database table.
- Updated the location, storm-map, storm-tracker, alerts, and weather-station
  client flows; the old snapshot instead has the earlier implementations.
- Added/changed server routes for sync profiles, personal weather stations,
  alert geometry, and storm ETA formatting.
- Split the newer `dev` command into a Vite-only command and a separate
  `dev:server` command. This pre-HTML snapshot's original `npm run dev` starts
  the full Express server with the Vite middleware.
- The newer repository has a Pages preview workflow and README. The old
  snapshot contains the earlier deployment workflow, project notes, and
  screenshot assets.

The recovery copy was created only after this comparison. Neither repository
was changed.

## Start the original full-stack app

Requirements: Node.js 20 and a PostgreSQL-compatible Neon database.

1. Install the locked dependencies:

   ```sh
   npm ci
   ```

2. Set `DATABASE_URL` in the environment or Replit Secrets to a **new or empty**
   PostgreSQL database. The server requires this variable at startup. The
   `.env.example` file lists variable names only; the server does not load a
   `.env` file automatically.

3. Apply the Drizzle schema to that database:

   ```sh
   npm run db:push
   ```

   This snapshot has no checked-in migration directory. `drizzle-kit push`
   creates/updates the schema from `shared/schema.ts`.

4. Start the full-stack development server:

   ```sh
   npm run dev
   ```

   It listens on port 5000 by default. The sanitized `run-config.toml` records
   the original Replit Node 20 run command, PostgreSQL module, and port mapping.

5. For a production build:

   ```sh
   npm run build
   npm start
   ```

### Replit package-install note

In this workspace, `npm ci` was blocked by Replit's package firewall because
the historical lockfile pins Vite 5.4.19, which the firewall rejected for a
Critical CVE. The lockfile is preserved as requested; the firewall was not
bypassed. The app build succeeded using dependencies already installed in the
workspace. A clean Replit install will need a safe dependency update first.

## Test results

The app was exercised through its original `server/index.ts`, routes, and React
client using a fresh, empty local PostgreSQL database populated from the
snapshot's Drizzle schema. No existing database or private records were used.
The isolated smoke-test harness substituted only the database adapter (local
PostgreSQL instead of Neon HTTP) and disabled email/SMS sending; those
test-only substitutions are not in this recovery copy or ZIP.

- **Location selection — passed.** The browser selected Pensacola, Florida;
  the location persisted across the app reload. `/api/geocode` returned a
  valid result using Nominatim.
- **Radar frame — passed for the US/NEXRAD path.** The app loaded the nearby
  NEXRAD station and received 97 radar PNG tiles with HTTP 200. Basemap tiles
  also loaded. The separate RainViewer tile proxy returned 404/410 during the
  same test.
- **Storm tracking — partially verified.** `/api/storms` returned HTTP 200,
  but an empty storm list. With no active storm sample, and RainViewer tile
  requests failing, this does not prove that a live storm track can be
  generated. The user-facing map and its NEXRAD radar layer did load.
- **NWS alerts — passed.** `/api/nws-alerts` returned HTTP 200 and two active
  alerts for the test location at that time.
- **Database — required to start.** The app validates the database connection
  before serving requests. The original Neon driver is preserved; supply a
  PostgreSQL-compatible `DATABASE_URL` and apply the schema.
- **Optional services — not fully restored.** AccuWeather MinuteCast returned
  403 without its API key. Email/SMS delivery was not tested and needs one of
  the configured email providers. The app loaded without client-side
  JavaScript errors.

The TypeScript check currently reports existing type errors in this snapshot;
the production build completed successfully.

## Package contents and privacy

The ZIP includes the TypeScript client and server, shared schema, scripts,
configuration, lockfile, and image assets. It has no database export or
private database records. The original `.replit` file contained a credential,
so it was removed from this copy and replaced by `run-config.toml`; `.env.example`
contains variable names with blank values only. A pasted conversation text
attachment and agent-only notes are not included.

## Pull request source copy

This folder is a source-only recovery snapshot. The large screenshot/reference
assets and downloadable ZIP are deliberately excluded from Git history. No client
source imports those screenshots; the historical server merely exposes an
optional attached_assets static directory. The full ZIP supplied separately
contains those reference images.

From the repository root, run `cd recovery/pre-html-2026-03-17` before the
startup steps above. This folder does not replace the root application or its
deployment configuration. No migration, dependency update, or live deployment
is performed by this PR. The preserved post-merge script is historical reference
only; do not run it against an existing database.
