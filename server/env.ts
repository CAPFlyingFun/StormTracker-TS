// Load ./.env (if present) before any other module reads process.env. Imported
// FIRST by server/index.ts and drizzle.config.ts: ES module imports are
// evaluated in order, so this runs before server/db.ts checks DATABASE_URL.
// Uses Node's built-in loader (Node >= 20.12); variables already set in the real
// environment win over the file.
import fs from "node:fs";
import path from "node:path";

const file = path.resolve(process.cwd(), ".env");
if (fs.existsSync(file) && typeof (process as any).loadEnvFile === "function") {
  (process as any).loadEnvFile(file);
}
