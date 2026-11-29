import { SECTOR_PROFILES, SUB_PROFILES } from "./config";
import { lintPack, type Finding } from "./lint";
import { diffPacks, packJson, packSource, scaffoldPack } from "./pack-tools";
import { PACKS } from "./tenants";

/**
 * The pack command line (spec step 12), as a function of an `Io` so a
 * test runs it without files. `main.ts` supplies the real one.
 *
 *   list                         the packs this build bundles
 *   validate <pack>              schema, digest, layers, locks, secrets
 *   lint <pack> [--strict]       validate plus the pack rules
 *   diff <pack> <pack>           what changes between two packs
 *   scaffold --id x --name "..." --sector s [--sub-profile p]
 *     [--name-ar "..."] [--production] [--format json|ts] [--out path]
 *
 * A <pack> is a bundled tenant id or a path to a pack JSON file. Nothing
 * is written but the `--out` path of scaffold, and no existing file is
 * overwritten.
 */
export interface Io {
  read(path: string): string | null;
  /** Returns false when the path exists (never overwrites). */
  writeNew(path: string, text: string): boolean;
  today(): string;
  /** Module ids this build ships, or null when they cannot be found. */
  moduleIds(): readonly string[] | null;
}

export interface CliResult {
  code: number;
  out: string;
}

const USAGE = "usage: list | validate <pack> | lint <pack> [--strict] | " +
  "diff <pack> <pack> | scaffold --id <id> --name <name> --sector " +
  `<${SECTOR_PROFILES.join("|")}> [--sub-profile <${SUB_PROFILES
    .join("|")}>] [--name-ar <name>] [--production] [--format json|ts] ` +
  "[--out <path>]";

const done = (code: number, ...lines: string[]): CliResult =>
  ({ code, out: lines.join("\n") });

function load(arg: string, io: Io): { pack: unknown } | { error: string } {
  const bundled = Object.hasOwn(PACKS, arg) ? PACKS[arg] : undefined;
  if (bundled !== undefined) return { pack: bundled };
  const text = io.read(arg);
  if (text === null) return { error: `no bundled pack or file "${arg}"` };
  try {
    return { pack: JSON.parse(text) as unknown };
  } catch {
    return { error: `"${arg}" is not valid JSON` };
  }
}

const show = (f: Finding): string =>
  `${f.level.padEnd(5)}  ${f.rule}  ${f.where}  ${f.message}`;

/** Rules that make a pack invalid, as opposed to a pack worth a look. */
const HARD = new Set(["schema", "extends", "valid"]);

function check(arg: string, io: Io, hardOnly: boolean, strict: boolean):
  CliResult {
  const l = load(arg, io);
  if ("error" in l) return done(2, l.error);
  const ids = io.moduleIds();
  const all = lintPack(l.pack, ids === null ? {} : { knownModules: ids });
  const found = hardOnly ? all.filter((f) => HARD.has(f.rule)) : all;
  const errors = found.filter((f) => f.level === "error").length;
  const warns = found.length - errors;
  const note = ids === null ? ["(module ids not checked: no module list)"]
    : [];
  const bad = errors > 0 || (strict && warns > 0);
  return done(bad ? 1 : 0, ...found.map(show), ...note,
    `${errors} error(s), ${warns} warning(s): ${bad ? "not ok" : "ok"}`);
}

function flags(rest: readonly string[]): { named: Map<string, string>;
  on: Set<string>; rest: string[] } | string {
  const valued = new Set(["--id", "--name", "--name-ar", "--sector",
    "--sub-profile", "--format", "--out"]);
  const out = { named: new Map<string, string>(), on: new Set<string>(),
    rest: [] as string[] };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i] ?? "";
    if (valued.has(a)) {
      const v = rest[++i];
      if (v === undefined) return `${a} needs a value`;
      out.named.set(a, v);
    } else if (a === "--strict" || a === "--production") out.on.add(a);
    else if (a.startsWith("--")) return `unknown flag ${a}`;
    else out.rest.push(a);
  }
  return out;
}

function scaffold(f: NonNullable<ReturnType<typeof flags>> & object,
  io: Io): CliResult {
  const get = (k: string): string | undefined => f.named.get(k);
  const sector = get("--sector") ?? "";
  const sub = get("--sub-profile") ?? null;
  const r = scaffoldPack({
    id: get("--id") ?? "", name: get("--name") ?? "",
    nameAr: get("--name-ar") ?? null,
    sector: sector as (typeof SECTOR_PROFILES)[number],
    subProfile: sub as (typeof SUB_PROFILES)[number] | null,
    kind: f.on.has("--production") ? "production" : "sandbox",
    createdAt: io.today() });
  if (!r.ok) return done(2, ...r.problems.map((p) => `error  ${p}`), USAGE);
  const ids = io.moduleIds();
  const found = lintPack(r.pack, ids === null ? {} : { knownModules: ids });
  const errors = found.filter((x) => x.level === "error");
  if (errors.length > 0) {
    return done(1, "the scaffold did not validate:", ...errors.map(show));
  }
  const tenantId = r.pack.manifest.id;
  const ts = (get("--format") ?? "json") === "ts";
  const text = ts ? packSource(r.pack, tenantId).file : packJson(r.pack);
  const lines: string[] = [];
  const out = get("--out");
  if (out === undefined) lines.push(text.trimEnd());
  else if (!io.writeNew(out, text)) {
    return done(2, `${out} exists; nothing was written`);
  } else lines.push(`wrote ${out}`);
  if (ts) {
    lines.push("add to PACKS in packages/tenant/src/tenants.ts:",
      ...packSource(r.pack, tenantId).registration.map((x) => `  ${x}`));
  }
  lines.push(...found.map(show),
    `to fill in from the client: ${found.length} item(s) above`);
  return done(0, ...lines);
}

export function runCli(argv: readonly string[], io: Io): CliResult {
  const [cmd, ...rest] = argv;
  const f = flags(rest);
  if (typeof f === "string") return done(2, f, USAGE);
  const one = (n: number): boolean => f.rest.length === n;
  switch (cmd) {
    case "list": {
      return done(0, ...Object.entries(PACKS).map(([id, p]) =>
        `${id}  ${p.manifest.id}@${p.manifest.version}  ${p.digest}`));
    }
    case "validate":
    case "lint": {
      if (!one(1)) return done(2, USAGE);
      return check(f.rest[0] ?? "", io, cmd === "validate",
        f.on.has("--strict"));
    }
    case "diff": {
      if (!one(2)) return done(2, USAGE);
      const a = load(f.rest[0] ?? "", io);
      const b = load(f.rest[1] ?? "", io);
      if ("error" in a) return done(2, a.error);
      if ("error" in b) return done(2, b.error);
      const d = diffPacks(a.pack, b.pack);
      if (!d.ok) return done(1, ...d.problems);
      return done(0, `${d.from} to ${d.to}`, ...d.summary,
        `${d.changes.length} change(s)`);
    }
    case "scaffold": return scaffold(f, io);
    default: return done(2, USAGE);
  }
}
