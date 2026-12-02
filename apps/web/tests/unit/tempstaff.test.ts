import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";
import { addDays, mondayOf, weekDates } from "../../src/tempstaff/dates";
import { tempNotes, tempTasks } from "../../src/tempstaff/feeds";
import { sheetItem } from "../../src/tempstaff/item";
import { agencyUsable, mayAct, seesPay, seesSheets, siteOfSeat, sitesFor,
  workingFor } from "../../src/tempstaff/model";
import { AR, EN, makeTx } from "../../src/tempstaff/strings";
import type { DayEntry } from "../../src/tempstaff/hours";
import type { TempAction } from "../../src/tempstaff/state";

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const HR = d.people.personas().hrId;
const WEEK = addDays(mondayOf(TODAY), -7);
const DAYS = weekDates(WEEK);
const MGR_SITE = siteOfSeat(d, { ...INITIAL, role: "manager" }) ?? "hq";

const send = (s: DemoState, a: TempAction): DemoState =>
  reduce(s, a as unknown as Action);
const st = { on: TODAY, by: HR };
const role = (s: DemoState, r: DemoState["role"]): DemoState =>
  ({ ...s, role: r });

const agency = (s: DemoState, checked = true): DemoState => send(s,
  { type: "tmp-agency-add", name: "Zarqan Demo Staffing", licenceNo: "L-1",
    checkedOn: checked ? TODAY : null, checkedBy: checked ? "HR" : "",
    reviewOn: checked ? addDays(TODAY, 365) : null, ...st });
const worker = (s: DemoState, rate = 1250): DemoState => send(s,
  { type: "tmp-worker-add", name: "Demo Temp", agencyId: "ag-1",
    trade: "Painter", rateFils: rate, ...st });
const place = (s: DemoState, date = DAYS[0] ?? WEEK, w = "wk-1"):
  DemoState => send(s, { type: "tmp-place", workerId: w, date,
  siteId: MGR_SITE, ...st });
const day = (date: string, start = "08:00", end = "16:30", breakMin = 30):
  DayEntry => ({ date, start, end, breakMin });
const enter = (s: DemoState, days: DayEntry[]): DemoState => send(s,
  { type: "tmp-sheet-enter", workerId: "wk-1", weekStart: WEEK, days,
    ...st });
const ready = (): DemoState => place(worker(agency(INITIAL)));

describe("module registration", () => {
  it("loads through the real registry", () => {
    const r = registry();
    expect(r.sections()).toContain("tempstaff");
    expect(r.itemKinds()).toContain("tempsheet");
    expect(r.areas().map((a) => a.id)).toContain("time.tempstaff");
    expect(r.slices().reducers.get("tmp-place")?.id).toBe("tempstaff");
    expect(r.audit().has("tmp-sheet-sign")).toBe(true);
    expect(r.resolvers()["tempsheet"]).toBeDefined();
    expect(r.ownerOf("section", "tempstaff")).toBe("tempstaff");
    const m = r.modules.find((x) => x.id === "tempstaff");
    expect(m?.sectors).toBeUndefined();
  });
  it("a module that is off adds no notes, tasks or areas", () => {
    const off = (id: string): boolean => id !== "tempstaff";
    expect(registry().notes(off).map((n) => n.id)).not.toContain(
      "tempstaff");
    expect(registry().tasks(off).map((n) => n.id)).not.toContain(
      "tempstaff");
    expect(registry().tasks().map((n) => n.id)).toContain("tempstaff");
  });
  it("the untouched story holds nothing", () => {
    expect(INITIAL.tmpAgencies).toEqual([]);
    expect(tempTasks(d, role(INITIAL, "hr"))).toEqual([]);
    expect(tempNotes(d, role(INITIAL, "manager"))).toEqual([]);
  });
});

describe("agencies and the licence rule", () => {
  it("an agency with no check recorded cannot be scheduled", () => {
    const s = place(worker(agency(INITIAL, false)));
    expect(s.tmpPlaces).toEqual([]);
    expect(agencyUsable(s.tmpAgencies[0]!, TODAY))
      .toEqual({ ok: false, why: "no-check" });
  });
  it("recording the check makes it usable until the review date", () => {
    let s = worker(agency(INITIAL, false));
    s = send(s, { type: "tmp-agency-check", id: "ag-1", licenceNo: "L-1",
      checkedOn: TODAY, checkedBy: "HR", reviewOn: addDays(TODAY, 30),
      ...st });
    expect(place(s).tmpPlaces).toHaveLength(1);
    const a = s.tmpAgencies[0]!;
    expect(agencyUsable(a, addDays(TODAY, 30)).ok).toBe(true);
    expect(agencyUsable(a, addDays(TODAY, 31)))
      .toEqual({ ok: false, why: "review-passed" });
    expect(place(s, addDays(TODAY, 31)).tmpPlaces).toEqual([]);
  });
  it("a check dated in the future or before it is reviewed is refused",
    () => {
      const s = worker(agency(INITIAL, false));
      const bad = (over: Partial<Extract<TempAction,
        { type: "tmp-agency-check" }>>): DemoState => send(s,
        { type: "tmp-agency-check", id: "ag-1", licenceNo: "L-1",
          checkedOn: TODAY, checkedBy: "HR", reviewOn: addDays(TODAY, 9),
          ...st, ...over });
      expect(bad({ checkedOn: addDays(TODAY, 1) })).toBe(s);
      expect(bad({ reviewOn: addDays(TODAY, -1) })).toBe(s);
      expect(bad({ checkedBy: " " })).toBe(s);
    });
  it("a suspended agency cannot be scheduled; reinstating undoes it",
    () => {
      let s = worker(agency(INITIAL));
      s = send(s, { type: "tmp-agency-status", id: "ag-1",
        status: "suspended", ...st });
      expect(place(s).tmpPlaces).toEqual([]);
      const again = send(s, { type: "tmp-agency-status", id: "ag-1",
        status: "suspended", ...st });
      expect(again).toBe(s);
      s = send(s, { type: "tmp-agency-status", id: "ag-1",
        status: "active", ...st });
      expect(place(s).tmpPlaces).toHaveLength(1);
    });
  it("temps are not employees: nothing touches the roster", () => {
    const s = ready();
    expect(s.tmpWorkers[0]?.id).toBe("wk-1");
    expect(d.people.people().some((p) => p.name.en === "Demo Temp"))
      .toBe(false);
  });
  it("a rate must be a positive whole number of fils", () => {
    const s = agency(INITIAL);
    expect(worker(s, 0)).toBe(s);
    expect(worker(s, 12.5)).toBe(s);
    expect(worker(s, -5)).toBe(s);
  });
});

describe("the week schedule", () => {
  it("one temp, one day: a second placement is a no-op", () => {
    const s = ready();
    expect(place(s)).toBe(s);
    expect(s.tmpPlaces[0]?.id).toBe(`wk-1@${DAYS[0]}`);
  });
  it("lifting is the undo of scheduling", () => {
    const s = ready();
    const t = send(s, { type: "tmp-unplace", workerId: "wk-1",
      date: DAYS[0] ?? WEEK, ...st });
    expect(t.tmpPlaces).toEqual([]);
    expect(send(t, { type: "tmp-unplace", workerId: "wk-1",
      date: DAYS[0] ?? WEEK, ...st })).toBe(t);
  });
  it("copy last week lands a week later, skips what is there and what " +
    "the rule refuses, and is idempotent", () => {
    let s = place(ready(), DAYS[1]);
    const next = addDays(WEEK, 7);
    const copy = (x: DemoState): DemoState => send(x, { type:
      "tmp-copy-week", from: WEEK, to: next, siteId: null, ...st });
    s = copy(s);
    expect(s.tmpPlaces.map((p) => p.date).sort()).toEqual([DAYS[0],
      DAYS[1], addDays(DAYS[0] ?? WEEK, 7), addDays(DAYS[1] ?? WEEK, 7)]);
    expect(copy(s)).toBe(s);
    // A site filter that matches nothing copies nothing.
    expect(send(s, { type: "tmp-copy-week", from: WEEK,
      to: addDays(WEEK, 14), siteId: "nowhere", ...st })).toBe(s);
    // Past the review date the copy skips the day.
    let t = place(ready());
    t = send(t, { type: "tmp-agency-check", id: "ag-1", licenceNo: "L-1",
      checkedOn: WEEK, checkedBy: "HR", reviewOn: addDays(WEEK, 3),
      ...st });
    expect(t.tmpAgencies[0]?.reviewOn).toBe(addDays(WEEK, 3));
    expect(copy(t)).toBe(t);
  });
  it("a Tuesday is not a week to copy", () => {
    const s = ready();
    expect(send(s, { type: "tmp-copy-week", from: DAYS[1] ?? WEEK,
      to: next(WEEK), siteId: null, ...st })).toBe(s);
  });
});
const next = (w: string): string => addDays(w, 7);

describe("timesheets", () => {
  it("hours are entered for a week the temp was scheduled", () => {
    const s = ready();
    const t = enter(s, [day(DAYS[0] ?? WEEK)]);
    expect(t.tmpSheets[0]).toMatchObject({ ref: "TS-0001",
      status: "submitted", minutes: 480, agencyId: "ag-1" });
    expect(enter(INITIAL, [day(DAYS[0] ?? WEEK)])).toBe(INITIAL);
    expect(enter(t, [day(DAYS[0] ?? WEEK)])).toBe(t);
    const none = place(worker(agency(INITIAL)), DAYS[0]);
    expect(send(none, { type: "tmp-sheet-enter", workerId: "wk-1",
      weekStart: next(WEEK), days: [day(next(WEEK))], ...st })).toBe(none);
  });
  it("an overnight day and a 0 hour day count as they should", () => {
    const t = enter(ready(), [day(DAYS[0] ?? WEEK, "22:00", "06:00", 0),
      day(DAYS[1] ?? WEEK, "09:00", "09:00", 0)]);
    expect(t.tmpSheets[0]?.minutes).toBe(480);
  });
  it("decline, then the manager enters again, then it is signed off",
    () => {
      let s = enter(ready(), [day(DAYS[0] ?? WEEK)]);
      const noReason = send(s, { type: "tmp-sheet-decline", id: "ts-1",
        reason: " ", ...st });
      expect(noReason).toBe(s);
      s = send(s, { type: "tmp-sheet-decline", id: "ts-1",
        reason: "Friday is missing", ...st });
      expect(s.tmpSheets[0]?.status).toBe("declined");
      expect(send(s, { type: "tmp-sheet-sign", id: "ts-1", ...st }))
        .toBe(s);
      s = enter(s, [day(DAYS[0] ?? WEEK), day(DAYS[4] ?? WEEK)]);
      expect(s.tmpSheets).toHaveLength(1);
      expect(s.tmpSheets[0]).toMatchObject({ status: "submitted",
        minutes: 960, reason: "" });
      s = send(s, { type: "tmp-sheet-sign", id: "ts-1", ...st });
      expect(s.tmpSheets[0]).toMatchObject({ status: "signed",
        rateFils: 1250 });
      expect(s.tmpSheets[0]?.events.map((e) => e.kind)).toEqual(
        ["entered", "declined", "entered", "signed"]);
      // A signed sheet cannot be overwritten or signed twice.
      expect(enter(s, [day(DAYS[2] ?? WEEK)])).toBe(s);
      expect(send(s, { type: "tmp-sheet-sign", id: "ts-1", ...st }))
        .toBe(s);
    });
  it("the rate is frozen at sign-off; a later rate change leaves it",
    () => {
      let s = enter(ready(), [day(DAYS[0] ?? WEEK)]);
      s = send(s, { type: "tmp-sheet-sign", id: "ts-1", ...st });
      s = send(s, { type: "tmp-worker-rate", id: "wk-1", rateFils: 2000,
        ...st });
      expect(s.tmpSheets[0]?.rateFils).toBe(1250);
    });
  it("taking a sign-off back reopens the sheet and is idempotent", () => {
    let s = enter(ready(), [day(DAYS[0] ?? WEEK)]);
    s = send(s, { type: "tmp-sheet-sign", id: "ts-1", ...st });
    s = send(s, { type: "tmp-sheet-reopen", id: "ts-1", ...st });
    expect(s.tmpSheets[0]).toMatchObject({ status: "submitted",
      rateFils: null });
    expect(send(s, { type: "tmp-sheet-reopen", id: "ts-1", ...st }))
      .toBe(s);
  });
  it("a week with a sheet keeps its placements", () => {
    const s = enter(ready(), [day(DAYS[0] ?? WEEK)]);
    expect(send(s, { type: "tmp-unplace", workerId: "wk-1",
      date: DAYS[0] ?? WEEK, ...st })).toBe(s);
  });
});

describe("the invoice check", () => {
  /** 8:00 to 16:30 less 30 minutes is 8 h; two days at 12.50 an hour. */
  const signed = (): DemoState => {
    let s = place(ready(), DAYS[1]);
    s = enter(s, [day(DAYS[0] ?? WEEK), day(DAYS[1] ?? WEEK)]);
    return send(s, { type: "tmp-sheet-sign", id: "ts-1", ...st });
  };
  const total = (s: DemoState, fils: number): DemoState => send(s,
    { type: "tmp-invoice-total", agencyId: "ag-1", from: WEEK, to: WEEK,
      totalFils: fils, invoiceRef: "INV-77", ...st });
  const id = `ag-1@${WEEK}@${WEEK}`;

  it("expected is hours signed off times the agreed rate", () => {
    const w = workingFor(signed(), "ag-1", WEEK, WEEK, 20000);
    expect(w.minutes).toBe(960);
    expect(w.expected).toBe(20000);
    expect(w.diff).toBe(0);
    expect(w.lines).toHaveLength(1);
  });
  it("shows the difference both ways and ignores unsigned sheets", () => {
    const s = signed();
    expect(workingFor(s, "ag-1", WEEK, WEEK, 21000).diff).toBe(1000);
    expect(workingFor(s, "ag-1", WEEK, WEEK, 19000).diff).toBe(-1000);
    expect(workingFor(INITIAL, "ag-1", WEEK, WEEK, null).expected).toBe(0);
  });
  it("hand-off needs a recorded total, every sheet decided, and a note " +
    "when the figures differ", () => {
    let s = signed();
    expect(send(s, { type: "tmp-invoice-handoff", id, note: "", ...st }))
      .toBe(s);
    s = total(s, 21000);
    expect(total(s, 21000)).toBe(s);
    expect(send(s, { type: "tmp-invoice-handoff", id, note: "  ", ...st }))
      .toBe(s);
    const t = send(s, { type: "tmp-invoice-handoff", id,
      note: "Agency added a call-out", ...st });
    expect(t.tmpInvoices[0]?.handoff).toMatchObject({ expected: 20000,
      diff: 1000, minutes: 960 });
    // Handing over twice changes nothing.
    expect(send(t, { type: "tmp-invoice-handoff", id, note: "x", ...st }))
      .toBe(t);
    // The total cannot change, and the sheet cannot reopen, once handed.
    expect(total(t, 5)).toBe(t);
    expect(send(t, { type: "tmp-sheet-reopen", id: "ts-1", ...st })).toBe(t);
    // Taking it back frees both, and is idempotent.
    const u = send(t, { type: "tmp-invoice-take-back", id, ...st });
    expect(u.tmpInvoices[0]?.handoff).toBeNull();
    expect(send(u, { type: "tmp-invoice-take-back", id, ...st })).toBe(u);
    expect(send(u, { type: "tmp-sheet-reopen", id: "ts-1", ...st })
      .tmpSheets[0]?.status).toBe("submitted");
  });
  it("a matching invoice needs no note", () => {
    const s = total(signed(), 20000);
    const t = send(s, { type: "tmp-invoice-handoff", id, note: "", ...st });
    expect(t.tmpInvoices[0]?.handoff?.diff).toBe(0);
  });
  it("a sheet still waiting blocks the hand-off", () => {
    let s = total(signed(), 20000);
    s = place(s, DAYS[3]);
    expect(s.tmpSheets).toHaveLength(1);
    s = send(s, { type: "tmp-sheet-reopen", id: "ts-1", ...st });
    expect(send(s, { type: "tmp-invoice-handoff", id, note: "n", ...st }))
      .toBe(s);
  });
  it("posts nothing: the ledger and payables slices are untouched", () => {
    const s = send(total(signed(), 20000), { type: "tmp-invoice-handoff",
      id, note: "", ...st });
    for (const k of Object.keys(s).filter((x) => !x.startsWith("tmp"))) {
      expect((s as unknown as Record<string, unknown>)[k], k)
        .toBe((INITIAL as unknown as Record<string, unknown>)[k]);
    }
  });
});

describe("seats", () => {
  const seat = (r: DemoState["role"]) => ({ role: r, readOnly: false });
  it("IT sees no pay and cannot open timesheets", () => {
    expect(seesPay(seat("it"))).toBe(false);
    expect(seesSheets(seat("it"))).toBe(false);
    expect(seesPay(seat("manager"))).toBe(false);
    expect(seesSheets(seat("manager"))).toBe(true);
    expect(seesPay(seat("hr")) && seesPay(seat("gm"))).toBe(true);
    expect(mayAct({ role: "hr", readOnly: true })).toBe(false);
  });
  it("a manager has one site; HR has them all", () => {
    expect(sitesFor(d, role(INITIAL, "manager"))).toEqual([MGR_SITE]);
    expect(sitesFor(d, role(INITIAL, "hr")).length).toBe(
      d.shifts.branches.length);
  });
  it("the item page is for sheet seats only", () => {
    const s = enter(ready(), [day(DAYS[0] ?? WEEK)]);
    const at = (r: DemoState["role"]) => sheetItem({ d, s: role(s, r),
      time: null }, "ts-1");
    expect(at("hr")?.fix).toEqual({ kind: "tempsheet", id: "ts-1" });
    expect(at("hr")?.pay).toBe(false);
    expect(at("it")).toBeNull();
    expect(at("employee")).toBeNull();
  });
  it("tasks go to HR for waiting sheets; notes to the manager for " +
    "declined ones", () => {
    let s = enter(ready(), [day(DAYS[0] ?? WEEK)]);
    expect(tempTasks(d, role(s, "hr"))).toHaveLength(1);
    expect(tempTasks(d, role(s, "it"))).toEqual([]);
    expect(tempTasks(d, role(s, "manager"))).toEqual([]);
    s = send(s, { type: "tmp-sheet-decline", id: "ts-1",
      reason: "Friday is missing", ...st });
    expect(tempTasks(d, role(s, "hr"))).toEqual([]);
    expect(tempNotes(d, role(s, "manager"))).toHaveLength(1);
    expect(tempNotes(d, role(s, "hr"))).toEqual([]);
  });
});

describe("audit lines", () => {
  it("every action writes one line with a reference and no name, " +
    "amount, hours or reason", () => {
    const lines: string[] = [];
    let s: DemoState = INITIAL;
    const run = (a: TempAction): void => {
      const line = auditFor(a as unknown as Action, s, d);
      expect(line, a.type).not.toBeNull();
      lines.push(`${line?.action} ${line?.summary} ${line?.subject.label}`);
      const next = send(s, a);
      expect(next, a.type).not.toBe(s);
      s = next;
    };
    run({ type: "tmp-agency-add", name: "Secret Agency Name",
      licenceNo: "LIC-SECRET", checkedOn: TODAY, checkedBy: "Someone",
      reviewOn: addDays(TODAY, 90), ...st });
    run({ type: "tmp-agency-check", id: "ag-1", licenceNo: "LIC-SECRET2",
      checkedOn: TODAY, checkedBy: "Someone", reviewOn: addDays(TODAY, 99),
      ...st });
    run({ type: "tmp-agency-status", id: "ag-1", status: "suspended",
      ...st });
    run({ type: "tmp-agency-status", id: "ag-1", status: "active", ...st });
    run({ type: "tmp-worker-add", name: "Secret Temp Name", agencyId: "ag-1",
      trade: "SecretTrade", rateFils: 987654, ...st });
    run({ type: "tmp-worker-rate", id: "wk-1", rateFils: 765432, ...st });
    run({ type: "tmp-worker-active", id: "wk-1", active: false, ...st });
    run({ type: "tmp-worker-active", id: "wk-1", active: true, ...st });
    run({ type: "tmp-place", workerId: "wk-1", date: DAYS[0] ?? WEEK,
      siteId: MGR_SITE, ...st });
    run({ type: "tmp-copy-week", from: WEEK, to: next(WEEK), siteId: null,
      ...st });
    run({ type: "tmp-sheet-enter", workerId: "wk-1", weekStart: WEEK,
      days: [day(DAYS[0] ?? WEEK)], ...st });
    run({ type: "tmp-sheet-decline", id: "ts-1", reason: "secret reason",
      ...st });
    run({ type: "tmp-sheet-enter", workerId: "wk-1", weekStart: WEEK,
      days: [day(DAYS[0] ?? WEEK, "07:00", "17:00", 0)], ...st });
    run({ type: "tmp-sheet-sign", id: "ts-1", ...st });
    run({ type: "tmp-sheet-reopen", id: "ts-1", ...st });
    run({ type: "tmp-sheet-sign", id: "ts-1", ...st });
    run({ type: "tmp-invoice-total", agencyId: "ag-1", from: WEEK, to: WEEK,
      totalFils: 135791, invoiceRef: "SECRET-INV", ...st });
    run({ type: "tmp-invoice-handoff", id: `ag-1@${WEEK}@${WEEK}`,
      note: "secret note", ...st });
    run({ type: "tmp-invoice-take-back", id: `ag-1@${WEEK}@${WEEK}`,
      ...st });
    run({ type: "tmp-unplace", workerId: "wk-1", date: next(WEEK), ...st });
    const text = lines.join("\n");
    for (const secret of ["Secret", "SECRET", "secret", "987654",
      "765432", "135791", "Someone"]) {
      expect(text).not.toContain(secret);
    }
    expect(text).toContain("AGY-0001");
    expect(text).toContain("TS-0001");
    expect(lines.length).toBe(20);
    expect(registry().audit().size).toBeGreaterThanOrEqual(16);
  });
  it("a no-op writes no line", () => {
    const s = ready();
    const a: TempAction = { type: "tmp-place", workerId: "wk-1",
      date: DAYS[0] ?? WEEK, siteId: MGR_SITE, ...st };
    expect(send(s, a)).toBe(s);
  });
});

describe("Arabic parity", () => {
  const holes = (t: string): string[] =>
    (t.match(/\{\w+\}/g) ?? []).sort();
  it("every key has Arabic with the same placeholders", () => {
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect(AR[k], k).toBeDefined();
      expect(holes(AR[k]), k).toEqual(holes(EN[k]));
      if (EN[k] !== "") expect(AR[k] !== "", k).toBe(true);
    }
    expect(Object.keys(AR).length).toBe(Object.keys(EN).length);
  });
  it("never says approved and the vendor is not named", () => {
    const all = JSON.stringify(EN) + JSON.stringify(AR);
    expect(all.toLowerCase()).not.toContain("approv");
    expect(all).not.toContain("Keka");
    expect(all).not.toContain("MOHRE");
  });
  it("fills placeholders", () => {
    expect(makeTx("en")("weekOf", { date: "x" })).toBe("Week of x");
    expect(makeTx("ar")("weekOf", { date: "x" })).toContain("x");
  });
});
