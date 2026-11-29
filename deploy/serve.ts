/**
 * Serve-only entry for containers: the same serve path as
 * packages/api/src/main.ts (`startServer`: monitor, /healthz, /readyz,
 * graceful shutdown), without its migration step, so the API container
 * needs only the runtime role (DATABASE_URL) and never the table
 * owner's password. Migrations run in the one-shot migrate job.
 */
import { loadStartConfig } from "../packages/api/src/config";
import { startServer } from "../packages/api/src/start-server";

async function main(): Promise<void> {
  const cfg = loadStartConfig(process.env);
  await startServer(cfg, { note: { migrations: "skipped (serve-only)" } });
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  process.stderr.write(`${message}\n`);
  process.exit(1);
});
