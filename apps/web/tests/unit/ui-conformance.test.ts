import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CHECKS } from "../../../../scripts/ui-conformance-probe.mjs";
import { screens, skeletonFindings }
  from "../../../../scripts/ui-conformance-static.mjs";

/**
 * The D page template, as a ratchet (LEDGER 24cr). The browser audit
 * (`pnpm ui:conformance --json docs/verification/ui-conformance.latest.json`)
 * measures every routed screen against the checklist in
 * scripts/ui-conformance-probe.mjs; its result is committed as
 * `latest.json`. This test holds that result to the baseline:
 *
 * - a screen may fail only the checks its baseline entry lists (a new
 *   screen has none), and a new Suspense fallback must be the shared
 *   Loading or a Skeleton;
 * - a screen routed by the navigation registry but absent from the
 *   audit fails (run the audit again);
 * - the baseline only shrinks: an entry that now passes must go
 *   (`UI_CONFORMANCE_WRITE=1` drops them; it can never add one).
 *
 * The live check against a running app is e2e/ui-conformance.spec.ts.
 * Every entry in the baseline carries a `why`. The goal is `{}`.
 */
const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const LATEST = join(ROOT, "docs", "verification",
  "ui-conformance.latest.json");
const BASELINE = join(import.meta.dirname, "ui-conformance.baseline.json");

interface Entry { checks: string[]; why: string }
interface Baseline { screens: Record<string, Entry>; suspense: string[] }
interface Row { key: string; checks: Record<string, boolean | null> }

const base: Baseline = JSON.parse(readFileSync(BASELINE, "utf8"));
const latest: Row[] = existsSync(LATEST)
  ? JSON.parse(readFileSync(LATEST, "utf8")) as Row[] : [];
const ids = CHECKS.map((c) => c.id);
const failing = (r: Row): string[] =>
  ids.filter((id) => r.checks[id] === false);
const suspense = skeletonFindings();

describe("UI conformance ratchet", () => {
  it("the checklist is the agreed eleven rules", () => {
    expect(ids).toEqual(["head", "crumbs", "state", "primary", "title",
      "rows", "flat", "empty", "buttons", "numerals", "sidetab"]);
  });

  it("the audit covers every routed screen", () => {
    const have = new Set(latest.map((r) => r.key));
    const missing = screens().map((s) => s.key).filter((k) => !have.has(k));
    expect(missing, "run: pnpm ui:conformance --json " +
      "docs/verification/ui-conformance.latest.json").toEqual([]);
  });

  it("no screen breaks a rule its baseline entry does not allow", () => {
    const worse: string[] = [];
    for (const r of latest) {
      const allowed = base.screens[r.key]?.checks ?? [];
      for (const id of failing(r)) {
        if (!allowed.includes(id)) worse.push(`${r.key}: ${id}`);
      }
    }
    expect(worse).toEqual([]);
  });

  it("no new loading state without the Skeleton", () => {
    expect(suspense.filter((f) => !base.suspense.includes(f))).toEqual([]);
  });

  it("every baseline entry says why", () => {
    for (const [key, e] of Object.entries(base.screens)) {
      expect(e.why.length, key).toBeGreaterThan(8);
    }
  });

  it("the baseline only shrinks (drop what now passes)", () => {
    const now = new Map(latest.map((r) => [r.key, failing(r)]));
    const next: Baseline = { screens: {}, suspense: [] };
    const stale: string[] = [];
    for (const [key, e] of Object.entries(base.screens)) {
      const still = e.checks.filter((c) => now.get(key)?.includes(c));
      if (still.length < e.checks.length) stale.push(key);
      if (still.length > 0) next.screens[key] = { ...e, checks: still };
    }
    next.suspense = base.suspense.filter((f) => suspense.includes(f));
    if (next.suspense.length < base.suspense.length) stale.push("suspense");
    if (process.env["UI_CONFORMANCE_WRITE"] === "1") {
      writeFileSync(BASELINE, `${JSON.stringify(next, null, 1)}\n`);
      return;
    }
    expect(stale, "UI_CONFORMANCE_WRITE=1 drops them").toEqual([]);
  });
});
