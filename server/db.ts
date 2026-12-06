import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { sql as dsql } from 'drizzle-orm';
import pg from 'pg';
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Database driver. The original app talked to Neon over HTTP, which cannot
// reach an ordinary PostgreSQL server. DATABASE_DRIVER picks explicitly:
//   neon — Neon serverless HTTP (the original adapter)
//   pg   — node-postgres TCP pool (local / self-hosted / most cloud Postgres)
// When it is unset, a *.neon.tech host selects neon and anything else pg.
const url = process.env.DATABASE_URL;
const explicit = (process.env.DATABASE_DRIVER || '').trim().toLowerCase();
if (explicit && explicit !== 'neon' && explicit !== 'pg') {
  throw new Error(`DATABASE_DRIVER must be "neon" or "pg" (got "${explicit}")`);
}
let host = '';
try { host = new URL(url).hostname; } catch { /* non-URL connection strings fall through to pg */ }
export const databaseDriver: 'neon' | 'pg' =
  (explicit as 'neon' | 'pg') || (host.endsWith('.neon.tech') ? 'neon' : 'pg');

export const pool = databaseDriver === 'pg' ? new pg.Pool({ connectionString: url }) : null;

// One query-builder type for the rest of the server: both drivers expose the
// same select/insert/update/delete API the app uses (it uses no transactions).
export const db: NodePgDatabase<typeof schema> = databaseDriver === 'neon'
  ? (drizzleNeon(neon(url), { schema }) as unknown as NodePgDatabase<typeof schema>)
  : drizzlePg(pool!, { schema });

// Driver-neutral connectivity check used at startup.
export async function pingDatabase(): Promise<void> {
  await db.execute(dsql`select 1`);
}
