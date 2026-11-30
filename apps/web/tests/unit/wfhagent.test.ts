import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { createT } from "../../src/i18n/t";
import { DAY_END } from "../../src/wfhagent/agent";
import { dayExplain } from "../../src/wfhagent/explain";
import {
  evidenceOf,
  peopleOf,
  purgeCount,
} from "../../src/wfhagent/model";
import { sessionOf } from "../../src/wfhagent/state";

const d = buildDemoSource().at({});
const ON = d.payCalendar().asOf;
const ME = "emp-020";
const run = (s: DemoState, ...as: Action[]): DemoState =>
  as.reduce((x, a) => reduce(x, a), s);
const e = { employeeId: ME, on: ON };
const agree = { type: "wfha-consent", decision: "granted", ...e } as const;

describe("the untouched story", () => {
  it("has no consent, no session and no samples", () => {
    expect(INITIAL.wfhAgent.consents).toEqual({});
    expect(INITIAL.wfhAgent.days).toEqual({});
    expect(INITIAL.wfhAgent.retentionDays).toBe(30);
    expect(peopleOf(INITIAL.wfhAgent, ON)).toEqual([]);
  });
  it("the headline figures do not move", () => {
    expect(d.headline().netTotalFils).toBe(93373094n);
  });
});

describe("the Demo agent", () => {
  it("refuses to start without agreement", () => {
    const s = run(INITIAL, { type: "wfha-start", ...e });
    expect(sessionOf(s.wfhAgent, ME).phase).toBe("refused");
    expect(sessionOf(s.wfhAgent, ME).refusal).toBe("CONSENT_REQUIRED");
    expect(s.wfhAgent.days).toEqual({});
  });

  it("starts, sends batches, pauses with a reason, resumes", () => {
    let s = run(INITIAL, agree, { type: "wfha-start", ...e });
    expect(sessionOf(s.wfhAgent, ME).phase).toBe("running");
    expect(s.wfhAgent.days[ME]?.[ON]?.batches).toHaveLength(1);
    s = run(s, { type: "wfha-pause", reason: "break", ...e },
      { type: "wfha-send", ...e }, { type: "wfha-resume", ...e },
      { type: "wfha-send", ...e });
    const day = s.wfhAgent.days[ME]![ON]!;
    expect(day.batches).toHaveLength(2);
    expect(day.pauses).toEqual([{ from: 600, to: 660, reason: "break" }]);
    const [ev] = evidenceOf(s.wfhAgent, ME, ON);
    expect(ev!.pausedMinutes).toBe(60);
    expect(ev!.activeMinutes + ev!.idleMinutes).toBe(120);
    expect(ev!.gapMinutes).toBe(0);
    expect(ev!.source).toBe("demo-agent");
  });

  it("is deterministic: the same steps give the same minutes", () => {
    const go = () => run(INITIAL, agree, { type: "wfha-start", ...e },
      { type: "wfha-send", ...e });
    expect(go().wfhAgent.days).toEqual(go().wfhAgent.days);
  });

  it("closes the record at 17:30 and stops", () => {
    let s = run(INITIAL, agree, { type: "wfha-start", ...e });
    for (let i = 0; i < 12; i++) s = run(s, { type: "wfha-send", ...e });
    const day = s.wfhAgent.days[ME]![ON]!;
    expect(day.open).toBe(false);
    expect(day.clockOut).toBe(DAY_END);
    expect(sessionOf(s.wfhAgent, ME).phase).toBe("off");
  });

  it("a pause needs a running agent and a listed reason", () => {
    const s = run(INITIAL, agree, { type: "wfha-start", ...e },
      { type: "wfha-stop", ...e },
      { type: "wfha-pause", reason: "break", ...e });
    expect(s.wfhAgent.days[ME]![ON]!.pauses).toEqual([]);
  });
});

describe("history, flags, retention and withdrawal", () => {
  const filled = run(INITIAL, agree, { type: "wfha-history", ...e });
  it("fills five working days, each flag once", () => {
    const ev = evidenceOf(filled.wfhAgent, ME, ON);
    expect(ev.map((x) => x.date)).toEqual(["2026-10-26", "2026-10-23",
      "2026-10-22", "2026-10-21", "2026-10-20"]);
    expect(ev.flatMap((x) => x.flags).sort()).toEqual(["hours-differ",
      "long-pause", "mostly-idle", "no-clock-out"]);
  });
  it("previews and then archives days before the period", () => {
    expect(purgeCount(filled.wfhAgent, ON, 3)).toEqual(
      { keepFrom: "2026-10-24", count: 4 });
    expect(purgeCount(filled.wfhAgent, ON, 30).count).toBe(0);
    const s = run(filled, { type: "wfha-retention", days: 3,
      keepFrom: "2026-10-24", by: "emp-002", on: ON });
    expect(evidenceOf(s.wfhAgent, ME, ON).map((x) => x.date))
      .toEqual(["2026-10-26"]);
    expect(s.wfhAgent.archived).toBe(4);
  });
  it("withdrawal stops the agent; archive moves the samples", () => {
    const on = run(filled, { type: "wfha-start", ...e });
    const kept = run(on, { type: "wfha-withdraw", archive: false, ...e });
    expect(sessionOf(kept.wfhAgent, ME).phase).toBe("refused");
    expect(evidenceOf(kept.wfhAgent, ME, ON)).toHaveLength(6);
    const gone = run(on, { type: "wfha-withdraw", archive: true, ...e });
    expect(evidenceOf(gone.wfhAgent, ME, ON)).toEqual([]);
    expect(gone.wfhAgent.archived).toBe(6);
    expect(peopleOf(gone.wfhAgent, ON)[0]?.consent.decision)
      .toBe("withdrawn");
  });
});

describe("audit and explain", () => {
  it("writes a line for every action, without minutes or reasons", () => {
    const acts: Action[] = [agree, { type: "wfha-start", ...e },
      { type: "wfha-send", ...e },
      { type: "wfha-pause", reason: "appointment", ...e },
      { type: "wfha-resume", ...e }, { type: "wfha-stop", ...e },
      { type: "wfha-history", ...e },
      { type: "wfha-withdraw", archive: true, ...e },
      { type: "wfha-retention", days: 7, keepFrom: "2026-10-20",
        by: "emp-002", on: ON }];
    let s = INITIAL;
    for (const a of acts) {
      const line = auditFor(a, s, d);
      expect(line, a.type).not.toBeNull();
      expect(line!.summary).not.toMatch(/appointment|\d+ min/);
      s = reduce(s, a);
    }
  });
  it("the working adds up to the result", () => {
    const [ev] = evidenceOf(run(INITIAL, agree,
      { type: "wfha-history", ...e }).wfhAgent, ME, ON);
    const x = dayExplain(createT("en"), ev!, "Test");
    const n = (i: number) => {
      const v = x.steps[i]?.value;
      return v?.kind === "count" ? v.n : NaN;
    };
    expect(n(0) - n(1) - n(2) - n(3)).toBe(n(4));
    expect(x.result.value).toEqual(x.steps[4]?.value);
  });
});
