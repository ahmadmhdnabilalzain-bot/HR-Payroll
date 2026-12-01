import { describe, expect, it } from "vitest";
import {
  DEMO_READER_DEVICE,
  DEMO_STRAY_PERSON,
} from "@payroll/time-client/reader";
import { contractProblems } from "../../src/components/explain";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { splitAwaiting } from "../../src/devices/model";
import { readersync as ar } from "../../src/i18n/ar/readersync";
import { readersync as en } from "../../src/i18n/en/readersync";
import { createT } from "../../src/i18n/t";
import { AREAS } from "../../src/readersync/areas";
import {
  bookedExplanation,
  errorsExplanation,
  runExplanation,
} from "../../src/readersync/explain";
import {
  canRetry,
  demoDevice,
  health,
  mayAct,
  mayOpen,
  nextSlot,
  planRetry,
  planRun,
  readerPunchesOf,
  type Planned,
} from "../../src/readersync/model";
import { filesUnder, readWeb } from "../helpers/files";

const d = buildDemoSource().at({});
const t = createT("en");
const send = (s: DemoState, a: unknown): DemoState =>
  reduce(s, a as Action);
/** What the screen does for one run: the log entry, then the import. */
const apply = (s: DemoState, p: Planned): DemoState => {
  let n = send(s, p.run);
  if (p.unmatched.length > 0) {
    n = send(n, { type: "dev-import", punches: p.unmatched, duplicates: 0,
      source: "Demo reader" });
  }
  return n;
};
const on = send(send(INITIAL, { type: "rs-switch", on: true,
  by: "emp-001", role: "hr" }),
  { type: "dev-add", device: demoDevice(d.people.asOf) });

describe("the switch: off and empty by default", () => {
  it("the default story is unchanged", () => {
    expect(INITIAL.readerSync).toEqual({ on: false, cursor: null });
    expect(INITIAL.readerRuns).toEqual([]);
    expect(INITIAL.readerPunches).toEqual([]);
  });
  it("a run while off changes nothing", () => {
    const p = planRun(d, { ...on, readerSync: { on: false, cursor: null } });
    const s = send(INITIAL, p.run);
    expect(s.readerRuns).toEqual([]);
  });
  it("switching to the same value is a no-op", () => {
    expect(send(INITIAL, { type: "rs-switch", on: false, by: "emp-001",
      role: "hr" })).toBe(INITIAL);
  });
});

describe("the Demo reader's day: run, fail, retry, run", () => {
  const p1 = planRun(d, on);
  const s1 = apply(on, p1);

  it("the first run books the morning punches as from reader", () => {
    expect(p1.run.run).toMatchObject({ status: "ok", attempt: 1,
      cursorBefore: null, until: `${d.people.asOf}T08:30:00`,
      unmatched: 1, errors: [] });
    expect(s1.readerRuns.map((r) => r.id)).toEqual(["rs-1"]);
    expect(s1.readerSync.cursor).toBe(`${d.people.asOf}T08:30:00`);
    const first = s1.readerPunches[0]!;
    expect(first.source).toBe("reader");
    expect(first.atUtc).toBe(`${d.people.asOf}T03:40:00.000Z`);
    expect(readerPunchesOf(s1, first.employeeId).length).toBeGreaterThan(0);
    expect(health(s1).booked).toBe(p1.run.run.matched);
  });

  it("the unmatched punch waits on the devices match page", () => {
    const { pick } = splitAwaiting(s1, d);
    expect(pick.map((x) => [x.p.badge, x.o.reason]))
      .toEqual([[DEMO_STRAY_PERSON, "no-holder"]]);
  });

  const p2 = planRun(d, s1);
  const s2 = apply(s1, p2);
  it("the noon run fails offline and keeps the cursor", () => {
    expect(nextSlot(s1)).toBe(2);
    expect(p2.run.run).toMatchObject({ status: "failed",
      failure: "offline", pulled: 0 });
    expect(s2.readerSync.cursor).toBe(s1.readerSync.cursor);
    expect(canRetry(s2.readerRuns[1]!)).toBe(true);
    expect(health(s2)).toMatchObject({ lastStatus: "failed",
      failedWaiting: 1, errorCount: 1 });
  });

  const p3 = planRetry(d, s2, s2.readerRuns[1]!);
  const s3 = apply(s2, p3);
  it("the retry tries the same span again and works", () => {
    expect(p3.run.run).toMatchObject({ status: "ok", attempt: 2,
      retryOf: "rs-2", until: `${d.people.asOf}T12:30:00` });
    expect(p3.run.run.errors.map((e) => e.problem)).toEqual(["person"]);
    expect(s3.readerRuns[1]?.retried).toBe(true);
    expect(canRetry(s3.readerRuns[1]!)).toBe(false);
    expect(canRetry(s3.readerRuns[2]!)).toBe(false);
    expect(health(s3)).toMatchObject({ failedWaiting: 0, punchErrors: 1,
      errorCount: 1 });
  });

  const p4 = planRun(d, s3);
  const s4 = apply(s3, p4);
  it("the evening run books the outs; a repeat keeps nothing", () => {
    expect(nextSlot(s2)).toBe(3);
    expect(p4.run.run.until).toBe(`${d.people.asOf}T17:30:00`);
    expect(s4.readerPunches.filter((p) => p.direction === "out").length)
      .toBe(p4.run.run.matched);
    const again = planRun(d, s4);
    expect(again.run.run).toMatchObject({ status: "ok", matched: 0,
      unmatched: 0 });
  });

  it("each figure explains itself and adds up", () => {
    for (const e of [errorsExplanation(health(s4), t),
      bookedExplanation(s4.readerRuns, health(s4).booked, t),
      ...s4.readerRuns.map((r) => runExplanation(r, t))]) {
      expect(contractProblems(e), e.id).toEqual([]);
    }
    for (const r of s4.readerRuns) {
      expect(r.matched + r.unmatched + r.duplicates + r.errors.length,
        r.id).toBe(r.pulled);
    }
  });

  it("every action writes one audit line, never a person code", () => {
    const lines = [
      auditFor({ type: "rs-switch", on: true } as unknown as Action,
        INITIAL, d),
      auditFor(p1.run as unknown as Action, on, d),
      auditFor(p2.run as unknown as Action, s1, d),
      auditFor(p3.run as unknown as Action, s2, d),
    ];
    expect(lines.map((l) => l?.action)).toEqual(["time.reader-sync-on",
      "time.reader-sync-ran", "time.reader-sync-failed",
      "time.reader-sync-retried"]);
    for (const l of lines) {
      expect(l?.area).toBe("time");
      expect(JSON.stringify(l)).not.toContain(DEMO_STRAY_PERSON);
    }
  });
});

describe("roles, areas and words", () => {
  it("HR and IT act, the General manager reads, others are out", () => {
    expect(["hr", "gm", "it", "manager", "employee"].map((r) =>
      [mayOpen(r as never), mayAct(r as never)])).toEqual([[true, true],
      [true, false], [true, true], [false, false], [false, false]]);
  });
  it("readers: HR, GM and IT's panels; the run log in IT's", () => {
    for (const a of AREAS) {
      expect(a.roles, a.id).toEqual(a.id === "time.reader-runs"
        ? ["it"] : ["hr", "gm", "it"]);
    }
  });
  it("every word in both languages with the same placeholders", () => {
    const ph = (v: string) => [...v.matchAll(/\{(\w+)\}/g)]
      .map((m) => m[1]).sort();
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en) as (keyof typeof en)[]) {
      expect(ph(ar[k]), k).toEqual(ph(en[k]));
    }
    const all = Object.values(en).join(" ").toLowerCase();
    expect(all).not.toMatch(/approved|certified|official|compliant/);
    expect(en.demoNote).toContain("Demo connector");
  });
  it("the module's files: short lines, no clock, no hover", () => {
    const files = [...filesUnder("src/readersync", [".ts", ".tsx",
      ".css"]), "src/i18n/en/readersync.ts", "src/i18n/ar/readersync.ts"];
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) {
      const text = readWeb(f);
      expect(/Date\.now|new Date\(\)/.test(text), f).toBe(false);
      expect(/:hover/.test(text), f).toBe(false);
      for (const line of text.split("\n")) {
        expect(line.length, `${f}: ${line}`).toBeLessThanOrEqual(80);
      }
    }
    expect(DEMO_READER_DEVICE).toBe("DEMO-RD-01");
  });
});

describe("a sync log line holds no raw line, no person code", () => {
  it("an error row is the line's place and the problem word only", () => {
    // The garbled line is inside the third slot of the day.
    const s2 = apply(apply(on, planRun(d, on)),
      planRun(d, apply(on, planRun(d, on))));
    const p = planRun(d, s2);
    const errs = p.run.run.errors;
    expect(errs.length).toBeGreaterThan(0);
    for (const e of errs) expect(Object.keys(e).sort()).toEqual(
      ["index", "problem"]);
    expect(JSON.stringify(p.run)).not.toContain(DEMO_READER_DEVICE + ",");
  });
  it("the run page never renders a raw line", () => {
    const src = readWeb("src/readersync/RunRecord.tsx");
    expect(src).not.toMatch(/\.raw\b/);
  });
});
