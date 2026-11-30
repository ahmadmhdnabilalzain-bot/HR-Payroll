#!/usr/bin/env node
/**
 * pnpm e2e:devices: the mobile device-matrix check (the acceptance gate
 * for the phone UI). Builds the app if dist/ is missing, serves it with
 * `vite preview` on port 4421, walks the matrix, writes a JSON and a
 * markdown report (and screenshots) under /tmp/claude-0/ui/devices/,
 * stops the server, and exits 1 when any check fails.
 *
 * Run it under the shared lock, one browser at a time:
 *   flock /tmp/claude-0/heavy.lock pnpm e2e:devices
 *
 * Flags: --devices="iPhone 14,Galaxy S22" (default: every device whose
 * shape is new), --all (every named device, even repeated shapes),
 * --orient=portrait|landscape, --roles=hr,gm, --resume (keep finished
 * configs), --no-fail (report only: the baseline), --out=DIR,
 * --build (build again first), --list (print the configs and stop).
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync }
  from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { hasViewportFitCover, scanHover } from "./css-scan.mjs";
import { ARABIC_ON, DEVICES, ORIENTATIONS, ROLES, shapeKey }
  from "./matrix.mjs";
import { buildReport } from "./report.mjs";
import { runMatrix } from "./run-matrix.mjs";

const WEB = fileURLToPath(new URL("../../", import.meta.url));
const PORT = 4421;
const BASE = `http://localhost:${PORT}`;

/** The flags as an object. */
export function parseArgs(argv) {
  const f = { devices: null, orient: null, roles: ROLES, out:
    "/tmp/claude-0/ui/devices" };
  for (const a of argv) {
    const [k, v] = a.replace(/^--/, "").split(/=(.*)/s);
    if (k === "devices") f.devices = v.split(",");
    else if (k === "orient") f.orient = v.split(",");
    else if (k === "roles") f.roles = v.split(",");
    else if (k === "out") f.out = v;
    else if (["all", "resume", "no-fail", "build", "list"].includes(k)) {
      f[k] = true;
    } else throw new Error(`unknown flag ${a}`);
  }
  return f;
}

/**
 * The configs to run, and which devices each one speaks for. A device
 * whose engine, viewport and pixel ratio repeat an earlier one is
 * measured once (unless --all); the report lists it under that one.
 */
export function plan(flags) {
  const chosen = flags.devices === null ? DEVICES
    : DEVICES.filter((d) => flags.devices.includes(d.name));
  const orients = flags.orient ?? ORIENTATIONS;
  const configs = [];
  const sameAs = {};
  const seen = new Map();
  for (const d of chosen) {
    for (const orientation of orients) {
      const key = shapeKey(d, orientation);
      const rep = seen.get(key);
      if (rep !== undefined && flags.all !== true) {
        const list = (sameAs[rep.name] ??= []);
        if (!list.includes(d.name)) list.push(d.name);
        continue;
      }
      seen.set(key, d);
      configs.push({ device: d, orientation, lang: "en" });
      if (ARABIC_ON.includes(d.name) && orientation === "portrait") {
        configs.push({ device: d, orientation, lang: "ar" });
      }
    }
  }
  return { configs, sameAs, chosen: chosen.map((d) => d.name) };
}

const alive = async () => {
  try {
    return (await fetch(`${BASE}/`, { signal: AbortSignal.timeout(2000) }))
      .ok;
  } catch {
    return false;
  }
};

async function serve() {
  if (await alive()) throw new Error(`${BASE} is already in use`);
  const child = spawn("pnpm", ["exec", "vite", "preview", "--port",
    String(PORT), "--strictPort"], { cwd: WEB, detached: true,
    stdio: "ignore" });
  child.unref();
  for (let i = 0; i < 60 && !(await alive()); i++) {
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!(await alive())) throw new Error(`no answer on ${BASE}`);
  return () => {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch { /* already gone */ }
  };
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  const { configs, sameAs, chosen } = plan(flags);
  if (flags.list) {
    for (const c of configs) {
      console.log(`${c.device.name} ${c.orientation} ${c.lang}`);
    }
    console.log(JSON.stringify(sameAs));
    return 0;
  }
  if (flags.build || !existsSync(join(WEB, "dist", "index.html"))) {
    const b = spawnSync("pnpm", ["exec", "vite", "build"], { cwd: WEB,
      stdio: "inherit" });
    if (b.status !== 0) throw new Error("vite build failed");
  }
  mkdirSync(flags.out, { recursive: true });
  const statics = {
    viewportFit: {
      source: hasViewportFitCover(readFileSync(join(WEB, "index.html"),
        "utf8")),
      dist: hasViewportFitCover(readFileSync(join(WEB, "dist",
        "index.html"), "utf8")) },
    hover: scanHover(join(WEB, "src")),
  };
  const stop = await serve();
  let records = [];
  const started = Date.now();
  try {
    records = await runMatrix({ configs, roles: flags.roles, base: BASE,
      out: flags.out, shots: join(flags.out, "shots"),
      resume: flags.resume === true, log: (s) => console.log(s) });
  } finally {
    stop();
  }
  const report = buildReport({ records, statics, sameAs, chosen,
    minutes: Math.round((Date.now() - started) / 600) / 100 });
  writeFileSync(join(flags.out, "report.json"),
    JSON.stringify(report.json, null, 1));
  writeFileSync(join(flags.out, "report.md"), report.markdown);
  console.log(`report: ${join(flags.out, "report.md")}`);
  console.log(`failures: ${report.json.totalFailures}`);
  return flags["no-fail"] || report.json.totalFailures === 0 ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().then((code) => process.exit(code), (e) => {
    console.error(e.message);
    process.exit(2);
  });
}
