#!/usr/bin/env node
/**
 * Runs the Playwright suite one named shard at a time, on a small
 * machine. See `scripts/e2e-shards.mjs` for the groups.
 *
 *   pnpm e2e:shard list                 the shards, their files, timeouts
 *   pnpm e2e:shard <name> [flags]       run one shard
 *   pnpm e2e:shard <group> [flags]      quick | walks | failopen | all:
 *                                       its shards, one after the other
 *   pnpm e2e:shard verify               every test is in a shard once
 *   pnpm e2e:shard serve | stop         start or stop the one preview server
 *
 * Flags: --resume (skip shards that passed for this same code and
 * build, and, inside the long walks, the chunks that passed), --rebuild
 * (build the app again; it is also built again whenever dist/ was not
 * built from the code as it is now),
 * --project=desktop|phone, --workers=N (default 1, capped at 2),
 * --timeout=MIN (replaces the shard's limit), and any flags after `--`
 * go to Playwright (for example `-- --grep "payslip"`).
 *
 * One preview server of the built app serves every shard (started if
 * nothing answers on E2E_PORT, default 4173, and stopped at the end
 * unless it was already running or E2E_KEEP_SERVER=1). Progress lines
 * go to e2e-progress/shards.jsonl and each shard's output to
 * e2e-progress/<name>.log (both git-ignored).
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, createWriteStream, existsSync, mkdirSync,
  openSync, readdirSync, readFileSync, statSync, writeFileSync, rmSync }
  from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkShards, GROUPS, SHARDS } from "./e2e-shards.mjs";
import { compareStamps, foreignServerMessage, parseStamp, sourceId,
  STAMP_FILE } from "./build-stamp.mjs";

export { sourceId };

const WEB = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(WEB, "e2e-progress");
const PORT = Number(process.env.E2E_PORT ?? "4173");
const BASE = `http://localhost:${PORT}`;
const SERVER_PID = join(OUT, "server.pid");
const MAX_WORKERS = 2;

/** The flags after the command; `--` ends them. */
export function parseArgs(argv) {
  const flags = { extra: [] };
  const names = [];
  const dash = argv.indexOf("--");
  const own = dash === -1 ? argv : argv.slice(0, dash);
  if (dash !== -1) flags.extra = argv.slice(dash + 1);
  for (const a of own) {
    if (a === "--resume") flags.resume = true;
    else if (a === "--rebuild") flags.rebuild = true;
    else if (a.startsWith("--project=")) flags.project = a.slice(10);
    else if (a.startsWith("--workers=")) flags.workers = Number(a.slice(10));
    else if (a.startsWith("--timeout=")) flags.timeout = Number(a.slice(10));
    else if (a.startsWith("--")) throw new Error(`unknown flag ${a}`);
    else names.push(a);
  }
  return { flags, names };
}

/** The shards a name stands for, in order. */
export function expand(name) {
  if (SHARDS[name] !== undefined) return [name];
  const groups = name === "all" ? GROUPS : GROUPS.includes(name) ? [name] : [];
  const out = Object.keys(SHARDS).filter((n) =>
    groups.includes(SHARDS[n].group));
  if (out.length === 0) throw new Error(`no shard or group named "${name}"`);
  return out;
}

/** The Playwright arguments for one shard. */
export function playwrightArgs(shard, flags, timeoutMin) {
  const workers = Math.min(MAX_WORKERS, Math.max(1, flags.workers ?? 1));
  const args = ["exec", "playwright", "test", "--trace", "off",
    `--workers=${workers}`, `--global-timeout=${timeoutMin * 60_000}`];
  const project = flags.project ?? shard.project;
  if (project !== undefined) args.push(`--project=${project}`);
  if (shard.grep !== undefined) args.push("--grep", shard.grep);
  args.push(...flags.extra, ...shard.files);
  return args;
}

const answers = async () => {
  try {
    const r = await fetch(`${BASE}/`, { signal: AbortSignal.timeout(2000) });
    return r.ok;
  } catch {
    return false;
  }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const STAMP = join(OUT, "dist-stamp.json");
const LOCAL_STAMP = join(WEB, "dist", STAMP_FILE);

/** A hash of every file name and byte under a folder; null if absent. */
export function hashDir(dir) {
  if (!existsSync(dir)) return null;
  const h = createHash("sha256");
  const walk = (abs, rel) => {
    for (const name of readdirSync(abs).sort()) {
      const p = join(abs, name);
      if (statSync(p).isDirectory()) walk(p, `${rel}${name}/`);
      else h.update(`${rel}${name}\0`).update(readFileSync(p));
    }
  };
  walk(dir, "");
  return h.digest("hex");
}

/**
 * Why dist/ cannot be trusted for this source, or null. It was built
 * from the stamped source, and its bytes are the ones stamped.
 */
export function staleReason({ stamp, source, dist }) {
  if (dist === null) return "there is no dist/";
  if (stamp === null) return "dist/ was not built by this runner";
  if (stamp.source !== source) return "dist/ was built from other code";
  if (stamp.dist !== dist) return "dist/ changed since it was built";
  return null;
}

function readStamp() {
  try {
    return JSON.parse(readFileSync(STAMP, "utf8"));
  } catch {
    return null;
  }
}

/** The build stamp the last build wrote into dist/, or null. */
function readLocalStamp() {
  try {
    return parseStamp(readFileSync(LOCAL_STAMP, "utf8"));
  } catch {
    return null;
  }
}

/**
 * Builds the app (dist/) when asked, when there is none, when it has no
 * build stamp, or when it was not built from the code as it is now.
 * Returns what the run tests: the source id and the hash of the dist/
 * that serves it.
 */
function build(rebuild) {
  const source = sourceId();
  const dir = join(WEB, "dist");
  const why = rebuild ? "--rebuild" : readLocalStamp() === null
    ? "dist/ has no build stamp" : staleReason({ stamp: readStamp(),
      source, dist: hashDir(dir) });
  if (why !== null) {
    console.log(`server: building the app (vite build): ${why}`);
    const b = spawnSync("pnpm", ["exec", "vite", "build"],
      { cwd: WEB, stdio: "inherit",
        env: { ...process.env, E2E_BUILD_STAMP: "1" } });
    if (b.status !== 0) throw new Error("vite build failed");
    // Pretty-printed so the line-length check (pnpm lines) stays green.
    writeFileSync(STAMP,
      JSON.stringify({ source, dist: hashDir(dir) }, null, 2) + "\n");
  }
  return { source, dist: hashDir(dir) };
}

/** The build stamp the server on BASE serves, or null if it has none. */
async function servedStamp() {
  try {
    const r = await fetch(`${BASE}/${STAMP_FILE}`,
      { signal: AbortSignal.timeout(2000) });
    return r.ok ? parseStamp(await r.text()) : null;
  } catch {
    return null;
  }
}

/** Why the server on BASE does not serve this build, or null if it does. */
async function servedProblem() {
  const local = readLocalStamp();
  if (local === null) return `${LOCAL_STAMP} is missing or unreadable`;
  const remote = await servedStamp();
  if (remote === null) {
    return `${BASE}/${STAMP_FILE} gives no build stamp (an older build, ` +
      "or another app)";
  }
  return compareStamps(local, remote);
}

/**
 * Makes sure the app answers on BASE; returns a stop function. A server
 * that already answers is reused only when it serves this same build
 * (its build stamp matches dist/'s); otherwise this throws and leaves
 * the other process alone. Set E2E_PORT to run on a free port instead.
 */
async function ensureServer(rebuild) {
  if (await answers()) {
    const built = build(rebuild);
    const problem = await servedProblem();
    if (problem !== null) {
      throw new Error(foreignServerMessage({ port: PORT,
        problems: [problem] }));
    }
    console.log(`server: reusing ${BASE}`);
    return { stop: () => undefined, built };
  }
  const built = build(rebuild);
  // The log is a file, not a pipe, so the server outlives this process.
  const fd = openSync(join(OUT, "server.log"), "a");
  const child = spawn("pnpm", ["exec", "vite", "preview", "--port",
    String(PORT), "--strictPort"], { cwd: WEB, detached: true,
    stdio: ["ignore", fd, fd] });
  child.unref();
  writeFileSync(SERVER_PID, String(child.pid));
  for (let i = 0; i < 60 && !(await answers()); i++) await sleep(500);
  if (!(await answers())) throw new Error(`no answer on ${BASE}`);
  console.log(`server: started on ${BASE} (pid ${child.pid})`);
  const keep = process.env.E2E_KEEP_SERVER === "1";
  return { built, stop: () => {
    if (keep) return;
    killGroup(child.pid, "SIGTERM");
    rmSync(SERVER_PID, { force: true });
  } };
}

function killGroup(pid, sig) {
  try {
    process.kill(-pid, sig);
  } catch {
    // Already gone.
  }
}

/** Counts from the Playwright summary lines at the end of the log. */
export function summary(text) {
  const out = {};
  const word = /^\s+(\d+) (passed|failed|skipped|flaky|did not run)\b/gm;
  for (const m of text.matchAll(word)) {
    out[m[2]] = Number(m[1]);
  }
  return out;
}

/** One shard in its own process group, stopped at its time limit. */
function runShard(name, flags, built) {
  const shard = SHARDS[name];
  const minutes = flags.timeout ?? shard.timeoutMin;
  const args = playwrightArgs(shard, flags, minutes);
  const env = { ...process.env, E2E_BASE_URL: BASE, ...shard.env,
    E2E_RUN_ID: `${built.source}:${String(built.dist).slice(0, 16)}` };
  if (flags.resume) {
    env.FAILOPEN_RESUME = "1";
    env.BLANK_RESUME = "1";
  }
  const logFile = join(OUT, `${name}.log`);
  const log = createWriteStream(logFile);
  const started = Date.now();
  console.log(`\n== shard ${name} (limit ${minutes} min): ` +
    `pnpm ${args.join(" ")}`);
  return new Promise((resolve) => {
    const child = spawn("pnpm", args, { cwd: WEB, env, detached: true,
      stdio: ["ignore", "pipe", "pipe"] });
    let timedOut = false;
    const stop = () => {
      timedOut = true;
      console.log(`shard ${name}: time limit reached, stopping`);
      killGroup(child.pid, "SIGTERM");
      setTimeout(() => killGroup(child.pid, "SIGKILL"), 15_000).unref();
    };
    // A little after Playwright's own global timeout, as a backstop.
    const timer = setTimeout(stop, (minutes + 2) * 60_000);
    for (const s of [child.stdout, child.stderr]) {
      s.on("data", (d) => {
        process.stdout.write(d);
        log.write(d);
      });
    }
    child.on("close", (code) => {
      clearTimeout(timer);
      killGroup(child.pid, "SIGKILL");
      log.end();
      const text = readFileSync(logFile, "utf8");
      const counts = summary(text);
      // Playwright's own limit ends the run: tests are left unrun.
      const globalCut = (counts["did not run"] ?? 0) > 0;
      const status = shardStatus({ timedOut, globalCut, code, counts });
      // Extra Playwright flags make a partial run: never counts as passed.
      // The source and dist hash say what was tested: --resume only
      // trusts a line for the same code and the same build.
      const line = { shard: name, status, code, counts,
        source: built.source, dist: built.dist,
        partial: flags.extra.length > 0,
        seconds: Math.round((Date.now() - started) / 1000),
        at: new Date().toISOString() };
      appendFileSync(join(OUT, "shards.jsonl"), JSON.stringify(line) + "\n");
      console.log(`shard ${name}: ${status} ${JSON.stringify(counts)} ` +
        `in ${line.seconds}s (log ${logFile})`);
      resolve(line);
    });
  });
}

/**
 * "passed" needs exit 0 and not an all-skipped run: a run where every
 * test was skipped tested nothing.
 */
export function shardStatus({ timedOut, globalCut, code, counts }) {
  if (timedOut || globalCut) return "timeout";
  if (code !== 0) return "failed";
  if ((counts.passed ?? 0) === 0 && (counts.skipped ?? 0) > 0) {
    return "failed";
  }
  return "passed";
}

/**
 * The shards whose last progress line says passed for this very code
 * and build. A line from another commit (or another dist/, or from
 * before lines carried them) is not evidence about the code as it is.
 */
export function passedFrom(text, built) {
  const done = new Set();
  for (const l of text.split("\n")) {
    if (l.trim() === "") continue;
    try {
      const r = JSON.parse(l);
      if (r.partial) continue;
      const same = r.source === built.source && r.dist === built.dist;
      if (r.status === "passed" && same) done.add(r.shard);
      else done.delete(r.shard);
    } catch {
      // A half-written line is ignored.
    }
  }
  return done;
}

function passedShards(built) {
  const file = join(OUT, "shards.jsonl");
  return existsSync(file) ? passedFrom(readFileSync(file, "utf8"), built)
    : new Set();
}

function list() {
  for (const [name, s] of Object.entries(SHARDS)) {
    console.log(`${name.padEnd(26)} ${s.group.padEnd(9)} ` +
      `${String(s.timeoutMin).padStart(3)} min  ${s.files.length} file(s)` +
      (s.grep ? `  grep ${s.grep}` : ""));
  }
}

/** Test keys (file and title path) that `playwright --list` names. */
function listed(args, env = {}) {
  const r = spawnSync("pnpm", ["exec", "playwright", "test", "--list",
    "--reporter=json", ...args], { cwd: WEB, encoding: "utf8",
    maxBuffer: 1 << 28, env: { ...process.env, E2E_BASE_URL: BASE, ...env } });
  const keys = new Set();
  const walk = (suite, path) => {
    const here = suite.file === undefined || suite.title === suite.file
      ? path : [...path, suite.title];
    for (const sp of suite.specs ?? []) {
      keys.add(`${sp.file}|${[...here, sp.title].join(" > ")}`);
    }
    for (const c of suite.suites ?? []) walk(c, here);
  };
  for (const s of JSON.parse(r.stdout).suites) walk(s, []);
  return keys;
}

/** Every test in the suite is in a shard; says which are in several. */
function verify() {
  const problems = checkShards();
  for (const p of problems) console.log(`SHARD LISTS: ${p}`);
  if (problems.length > 0) {
    process.exitCode = 1;
    return;
  }
  const whole = listed([]);
  const seen = new Map();
  for (const [name, s] of Object.entries(SHARDS)) {
    const args = [];
    if (s.project !== undefined) args.push(`--project=${s.project}`);
    if (s.grep !== undefined) args.push("--grep", s.grep);
    const keys = listed([...args, ...s.files], s.env);
    console.log(`${name.padEnd(26)} ${keys.size}`);
    for (const k of keys) seen.set(k, [...(seen.get(k) ?? []), name]);
  }
  const missing = [...whole].filter((k) => !seen.has(k));
  const twice = [...seen].filter(([, v]) => v.length > 1);
  console.log(`whole suite: ${whole.size} tests; in a shard: ` +
    `${[...whole].length - missing.length}`);
  for (const k of missing) console.log(`NOT IN ANY SHARD: ${k}`);
  for (const [k, v] of twice) console.log(`in several (${v}): ${k}`);
  process.exitCode = missing.length === 0 ? 0 : 1;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === undefined || cmd === "list") return list();
  if (cmd === "verify") return verify();
  if (cmd === "serve") {
    process.env.E2E_KEEP_SERVER = "1";
    await ensureServer(rest.includes("--rebuild"));
    return undefined; // the server stays up: `stop` ends it
  }
  if (cmd === "stop") {
    if (existsSync(SERVER_PID)) {
      killGroup(Number(readFileSync(SERVER_PID, "utf8")), "SIGTERM");
      rmSync(SERVER_PID, { force: true });
      console.log("server stopped");
    }
    return undefined;
  }
  const { flags, names: more } = parseArgs(rest);
  // Every name given runs, in order: a second shard is never dropped.
  const names = [cmd, ...more].flatMap(expand);
  const { stop: stopServer, built } = await ensureServer(
    flags.rebuild === true);
  const skip = flags.resume ? passedShards(built) : new Set();
  const results = [];
  try {
    for (const n of names) {
      if (skip.has(n)) {
        console.log(`shard ${n}: passed before, skipped (--resume)`);
        continue;
      }
      results.push(await runShard(n, flags, built));
    }
  } finally {
    stopServer();
  }
  const bad = results.filter((r) => r.status !== "passed");
  console.log(`\n${results.length} shard(s) run, ${bad.length} not passed` +
    (bad.length ? `: ${bad.map((r) => `${r.shard} ${r.status}`).join(", ")}`
      : ""));
  process.exitCode = bad.length === 0 ? 0 : 1;
  return undefined;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(2);
  });
}
