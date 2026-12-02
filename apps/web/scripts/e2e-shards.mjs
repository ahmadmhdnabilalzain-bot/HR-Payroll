/**
 * The named groups ("shards") of the Playwright suite. Each runs alone
 * on one worker (`pnpm e2e:shard <name>`), so a 16 GB shared machine is
 * never asked for more than one browser at a time. A spec file may sit
 * in more than one shard only when the shards split it by `grep`
 * (leak-scan, failopen, no-blank-page). The unit test
 * `scripts/e2e-shards.test.mjs` (root) keeps every spec in a shard.
 *
 * The "quick" shards are defined here WITHOUT specs. Their members come
 * from `e2e/shards.d/<module>.json`, one file per module, each
 * {"<shard name>": ["spec-name", ...]}, found by a directory read. A
 * client copy that removes a module deletes its spec files and its
 * shards.d file: nothing else to edit. A quick shard left with no spec
 * drops out. `checkShards()` (run by `verify` and the unit test) names
 * a spec in no shard and a shards.d entry for a missing spec or shard.
 * The walks and failopen shards are platform: their specs are listed
 * here.
 *
 * Fields: files (spec paths), grep (a title filter), project, env,
 * timeoutMin (the whole shard is stopped after this), group
 * (quick, walks or failopen: what `all` runs, in that order).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const WEB = fileURLToPath(new URL("../", import.meta.url));
const DIR = fileURLToPath(new URL("../e2e/shards.d/", import.meta.url));

const spec = (...names) => names.map((n) => `e2e/${n}.spec.ts`);

/** shards.d/*.json, in file-name order: [{ file, shards }]. */
const readMembers = () => existsSync(DIR)
  ? readdirSync(DIR).filter((f) => f.endsWith(".json")).sort()
    .map((file) => ({ file,
      shards: JSON.parse(readFileSync(DIR + file, "utf8")) }))
  : [];
const members = readMembers();

const ROLES = ["hr", "gm", "manager", "employee", "it"];
const SIZES = { phone: "428x926", desktop: "1366x768" };

const shard = (name, group, timeoutMin, files, more = {}) =>
  [name, { group, timeoutMin, files, ...more }];

/** A quick shard: its specs come from shards.d (see the header). */
const q = (name, timeoutMin, more = {}) =>
  shard(name, "quick", timeoutMin, [], more);

const quick = [
  q("core", 20), q("pay", 20), q("people", 25), q("requests", 25),
  q("time", 20), q("intel", 25), q("reports", 20),
  q("ui-conformance", 20), q("setup", 15), q("sweeps", 20),
  q("switched", 30),
  // Runs with the walks' settings (the later definition won before).
  shard("blank-ratchet", "walks", 40, spec("blank-pages"),
    { project: "desktop" }),
  q("session", 10), q("resign", 15), q("bulk", 15), q("ledger", 20),
  q("payables", 20), q("einvoice", 15), q("crm", 15), q("helpdesk", 15),
  q("warnings", 15), q("contracts", 15), q("pos", 15),
  q("security-platform", 25), q("security-controls", 15),
  q("people-core", 25),
  q("hire-extras", 25),
  q("golden", 25, { project: "desktop" }),
  // The phone matrix's known-answer checks and a smoke walk; the whole
  // matrix is `pnpm e2e:devices` (e2e/devices/run.mjs), not a shard.
  q("devices", 10, { project: "desktop" }),
  q("scenarios", 20), q("pay-extras", 15),
  q("perf", 25),
  q("projects", 10), q("forecast", 10), q("demo-connectors", 10),
  // LEDGER b7: the three finance features behind their Setup switches.
  shard("b7-finance", "quick", 25, spec("b7-finance-switch",
    "b7-finance-connectors", "b7-finance-filedrop", "b7-finance-einvx")),
  // Phone width: no sideways scroll on the main screens (one browser).
  shard("phone-sideways", "quick", 15, spec("phone-no-sideways"),
    { project: "desktop" }),
  // The phone clock bar: where it shows, its label, the end of the page.
  shard("phone-clock-bar", "quick", 15, spec("phone-clock-bar"),
    { project: "phone" }),
];

const walks = [
  shard("nodead-bell", "walks", 20, spec("no-dead-bell")),
  shard("nodead-clicks", "walks", 75, spec("no-dead-clicks")),
  shard("nodead-dashboards", "walks", 20, spec("no-dead-dashboards")),
  shard("nodead-home", "walks", 25, spec("no-dead-home")),
  shard("leak-bank-hidden", "walks", 60, spec("leak-scan"),
    { grep: "no amount shows while hidden: [a-z_]+$",
      project: "desktop" }),
  shard("leak-bank-action", "walks", 60, spec("leak-scan"),
    { grep: "no amount shows after an action while hidden: [a-z_]+$",
      project: "desktop" }),
  shard("leak-bank-xtra", "walks", 60, spec("leak-scan"),
    { grep: "no amount shows while hidden with extras on: [a-z_]+$",
      project: "desktop" }),
  shard("leak-bank-finance", "walks", 30, spec("leak-scan"),
    { grep: "finance switches on: [a-z_]+$", project: "desktop" }),
  ...["najma", "mirsal", "elnilein"].map((t) => shard(`leak-${t}`, "walks",
    45, spec("leak-scan"), { grep: `while hidden: ${t},`,
      project: "desktop" })),
  // (The LEDGER 24v ratchet, blank-ratchet, sits in the list above.)
  shard("blank-bank", "walks", 40, spec("no-blank-page"),
    { grep: "bank, ", project: "desktop" }),
  ...["najma", "mirsal", "elnilein"].map((t) => shard(`blank-${t}`,
    "walks", 40, spec("no-blank-page"), { grep: `${t}, `,
      project: "desktop" })),
];

/** One shard per role and size: each is hours as one test, minutes as
 * chunks, and resumes from its progress file. */
const failopen = [
  shard("failopen-weak-graphics", "failopen", 10, spec("failopen"),
    { grep: "weak graphics", project: "desktop" }),
  ...ROLES.flatMap((role) => Object.entries(SIZES).map(([size, wh]) =>
    shard(`failopen-${role}-${size}`, "failopen", role === "hr" ||
      role === "gm" ? 90 : 45, spec("failopen"), {
      grep: `fail-open absent ${role} ${wh}`, project: "desktop",
      env: { FAILOPEN_ROLES: role, FAILOPEN_SIZES: wh },
    }))),
];

const all = Object.fromEntries([...quick, ...walks, ...failopen]);
const fixed = new Set(Object.values(all).flatMap((s) => s.files));
for (const { shards } of members) {
  for (const [name, names] of Object.entries(shards)) {
    if (all[name] !== undefined) all[name].files.push(...spec(...names));
  }
}
for (const s of Object.values(all)) s.files = [...new Set(s.files)];

/** Quick shards with no spec left (their module was removed) drop out. */
export const SHARDS = Object.fromEntries(Object.entries(all)
  .filter(([, s]) => s.group !== "quick" || s.files.length > 0));
export const GROUPS = ["quick", "walks", "failopen"];

/** Problems with shard membership, as messages ([] when sound). */
export const checkShards = (dir = WEB) => {
  const out = [];
  const listed = new Set(members.flatMap((m) => Object.values(m.shards)
    .flatMap((names) => spec(...names))));
  for (const f of fixed) listed.add(f);
  const onDisk = readdirSync(dir + "e2e").filter((f) =>
    f.endsWith(".spec.ts")).map((f) => `e2e/${f}`);
  for (const f of onDisk) {
    if (!listed.has(f)) {
      out.push(`${f} is in no shard: add it to a file in ` +
        `e2e/shards.d/ (one per module)`);
    }
  }
  for (const { file, shards: byName } of members) {
    for (const [name, names] of Object.entries(byName)) {
      if (all[name] === undefined || all[name].group !== "quick") {
        out.push(`e2e/shards.d/${file}: "${name}" is not a quick shard`);
      }
      for (const f of spec(...names)) {
        if (!existsSync(dir + f)) {
          out.push(`e2e/shards.d/${file}: ${name}: ${f} does not exist ` +
            `(if the module was removed, delete ${file})`);
        }
      }
    }
  }
  return out;
};
