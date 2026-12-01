/**
 * The build stamp: dist/build-stamp.json, written at every `vite build`
 * (the buildStamp plugin in vite.config.ts). It names the commit, the
 * source id (the commit, plus a hash of any uncommitted change) and the
 * checkout that built the app. The e2e runner reads it back from the
 * server on its port, so it never reuses a server serving another build.
 * The helpers are pure; git is only run by the functions that need it.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const STAMP_FILE = "build-stamp.json";
const WEB = fileURLToPath(new URL("..", import.meta.url));
const FIELDS = ["commit", "source", "web"];

const vcs = (args) => spawnSync("git", args, { cwd: WEB,
  encoding: "utf8" });

/** A stamp: the three fields, and nothing else. */
export function makeStamp({ commit, source, web }) {
  return { commit, source, web };
}

/** Null when the stamps agree; else one line naming each field that differs. */
export function compareStamps(expected, actual) {
  const diffs = FIELDS.filter((f) => expected[f] !== actual[f]).map((f) =>
    `${f} differs: expected ${JSON.stringify(expected[f])}, ` +
    `got ${JSON.stringify(actual[f])}`);
  return diffs.length === 0 ? null : diffs.join("; ");
}

/** The stamp in `text`, or null if it is not one (say, an HTML page). */
export function parseStamp(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const isObject = typeof data === "object" && data !== null &&
    !Array.isArray(data);
  if (!isObject || !FIELDS.every((f) => typeof data[f] === "string")) {
    return null;
  }
  return makeStamp(data);
}

/** The message for a server that answers but serves another build. */
export function foreignServerMessage({ port, problems }) {
  return [
    `port ${port} is answered by a server that does not serve this build:`,
    ...problems.map((p) => `  - ${p}`),
    "stop the other server on this port (e.g. the process listening " +
      "there), or set E2E_PORT to a free port.",
  ].join("\n");
}

/** The commit HEAD names, or "unknown" when git cannot say. */
export function headCommit(run = vcs) {
  const head = run(["rev-parse", "HEAD"]);
  if (head.status !== 0) return "unknown";
  return head.stdout.trim();
}

/**
 * What the code is: the commit, plus a hash of any uncommitted change
 * (tracked diff and untracked file names), so an edit after the commit
 * is a different source too.
 */
export function sourceId(run = vcs) {
  const head = run(["rev-parse", "HEAD"]);
  if (head.status !== 0) return "unknown";
  const sha = head.stdout.trim();
  const diff = run(["diff", "HEAD", "--", "."]).stdout ?? "";
  const loose = run(["ls-files", "--others", "--exclude-standard", "."])
    .stdout ?? "";
  if (diff === "" && loose === "") return sha;
  return `${sha}+${createHash("sha256").update(diff).update(loose)
    .digest("hex").slice(0, 12)}`;
}

/**
 * A short id for a checkout folder: a hash, so the stamp never holds the
 * absolute path of the machine that built it.
 */
export function checkoutId(dir) {
  return createHash("sha256").update(resolve(dir)).digest("hex")
    .slice(0, 16);
}

/** The stamp for the checkout as it is now, for a build to write. */
export function currentStamp(run = vcs) {
  return makeStamp({ commit: headCommit(run), source: sourceId(run),
    web: checkoutId(WEB) });
}
