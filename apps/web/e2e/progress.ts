import { appendFileSync, existsSync, mkdirSync, readFileSync }
  from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";

/**
 * Progress file for the long walks (fail-open, no-blank-page). A walk
 * is cut into chunks of routes; each chunk is its own test with a fresh
 * browser page (so a crash or an out-of-memory kill costs one chunk,
 * not the whole walk). After a chunk runs, one JSON line says whether
 * it passed. With `<PREFIX>_RESUME=1` a chunk whose last line says
 * "passed" is skipped, so a cut-short walk is continued, not restarted.
 * A chunk that failed or never finished has no "passed" line and runs
 * again. Nothing is weakened: a chunk runs the same checks as before.
 */
export interface ChunkRecord {
  key: string;
  /** E2E_RUN_ID of the run that wrote it (see `runId`). */
  run?: string;
  status: "passed" | "failed";
  routes: number;
  findings: string[];
  at: string;
}

/** Where the progress files live (git-ignored). */
export const PROGRESS_DIR = process.env["E2E_PROGRESS_DIR"] ??
  join(import.meta.dirname, "..", "e2e-progress");

/**
 * Which code and build a run tests (set by scripts/e2e-shard.mjs). A
 * chunk that passed under another id says nothing about this code, so
 * it is not skipped on resume. Empty when Playwright is run directly.
 */
export const runId = (): string => process.env["E2E_RUN_ID"] ?? "";

/** A short stable id for a list of routes (a changed list is new work). */
export function digest(routes: readonly string[]): string {
  return createHash("sha1").update(routes.join("\n")).digest("hex")
    .slice(0, 8);
}

/** Cuts a list into pieces of at most `size`. */
export function chunks<T>(list: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += Math.max(1, size)) {
    out.push(list.slice(i, i + Math.max(1, size)));
  }
  return out;
}

/** The keys whose last line says "passed", for this run id. */
export function passedKeys(file: string, run: string = runId())
  : Set<string> {
  const done = new Set<string>();
  if (!existsSync(file)) return done;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (line.trim() === "") continue;
    try {
      const r = JSON.parse(line) as ChunkRecord;
      if (r.status === "passed" && (r.run ?? "") === run) done.add(r.key);
      else done.delete(r.key);
    } catch {
      // A half-written last line (a killed run) is ignored.
    }
  }
  return done;
}

/** Appends one line; creates the folder first. */
export function record(file: string, r: ChunkRecord): void {
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, JSON.stringify({ ...r, run: runId() }) + "\n");
}
