/**
 * Builds the Pages Functions artefacts for a Direct Upload deployment:
 *   build/functions/_worker.bundle  the compiled Functions (multipart body)
 *   build/functions/_routes.json    sends only /api/* to the Functions
 * They are written outside dist/ so the bundle is never uploaded as a
 * static asset. The lead uploads both with the Pages "create deployment" API; see README.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";

const OUT = "build/functions";
const COMPATIBILITY_DATE = "2026-10-15";

const ROUTES = {
  version: 1,
  description: "Only the contact endpoint runs in the Functions Worker.",
  include: ["/api/*"],
  exclude: [],
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
execFileSync(
  "pnpm",
  [
    "exec",
    "wrangler",
    "pages",
    "functions",
    "build",
    "functions",
    "--outfile",
    `${OUT}/_worker.bundle`,
    "--minify",
    "--compatibility-date",
    COMPATIBILITY_DATE,
    "--output-config-path",
    `${OUT}/functions-filepath-routing-config.json`,
  ],
  { stdio: "inherit" },
);
writeFileSync(`${OUT}/_routes.json`, `${JSON.stringify(ROUTES, null, 2)}\n`);
console.log(`Wrote the Functions artefacts to ${OUT}/`);
