import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { buildTimeSource } from "../../src/demo/data/time";
import { settlementTotal } from "../../src/demo/figures";
import { decodeStory, encodeStory } from "../../src/demo/persist";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks, unreadCount }
  from "../../src/home/inbox/model";
import { waitingRows } from "../../src/home/waiting";
import { ownDoc, waitingForMe } from "../../src/exitdocs/access";
import {
  buildDoc,
  CHOICE_INITIAL,
  isStale,
  lockedBy,
  noticeFor,
  resolveChoice,
  stateOf,
} from "../../src/exitdocs/model";
import { settlementDocPdf } from "../../src/exitdocs/pdf";
import { exitDocStart, SEED_DOC_ID } from "../../src/exitdocs/seed";
import { servedFor } from "../../src/exitdocs/served";
import {
  docOf,
  draftValid,
  EXITDOC_INITIAL,
  liveDoc,
  plainDoc,
} from "../../src/exitdocs/state";
import { exitDocTasks } from "../../src/exitdocs/work";
import { registry } from "../../src/kernel/registry";
import { railCount, railFor } from "../../src/nav/rail";
import { asSeat, seatOf } from "../../src/nav/seats";
import { meOf } from "../../src/payrun/flow/view";

/**
 * The story starts with the leaver's settlement document on record
 * (exitdocs/seed.ts), so the Settlement document tab shows its lines.
 * Its figures come from the same settlement the Final settlements page
 * shows, and it asks nothing of anyone: no count moves for any seat.
 */
const d = buildDemoSource().at({});
const x = buildPayView().settlements[0]!;
const timeData = buildTimeSource().data;
/** As the state keeps it (plain data), and as it is read (fils). */
const stored = INITIAL.settleDocs[0]!;
const doc = liveDoc(INITIAL, x.employeeId)!;
/** The start state with no document: what the story was before. */
const EMPTY: DemoState = { ...INITIAL, settleDocs: [], nextSettleDoc: 1 };
const seat = (s: DemoState, role: Role, meId: string | null = null)
  : DemoState => ({ ...s, role, meId });

describe("the seeded settlement document", () => {
  it("is the leaver's, signed, in the start state", () => {
    expect(INITIAL.settleDocs).toHaveLength(1);
    expect(stored.id).toBe(SEED_DOC_ID);
    expect(doc.id).toBe(SEED_DOC_ID);
    expect(doc.employeeId).toBe(x.employeeId);
    expect(doc.reference).toBe("SD-2026-0001");
    expect(INITIAL.nextSettleDoc).toBe(2);
    expect(docOf(stored)).toEqual(doc);
    expect(stateOf(doc)).toBe("signed");
    expect(doc.sign).toMatchObject({ by: x.employeeId, method: "typed",
      typed: x.name });
    expect(doc.issuedBy).toBe(personFor(d, "hr"));
    expect(doc.lastDay).toBe(x.lastDay);
    expect(doc.payBy).toBe(x.due);
    // Dates before the demo clock: history, not a future event.
    expect(doc.issuedOn < d.people.asOf).toBe(true);
    expect(doc.sign!.on < d.people.asOf).toBe(true);
    expect(doc.issuedOn <= doc.sign!.on).toBe(true);
    // A valid issue, as the reducer would accept it.
    expect(draftValid(doc)).toBe(true);
    expect(EXITDOC_INITIAL.settleDocs).toEqual([]);
  });

  it("adds to exactly the settlement's 191,702.27", () => {
    const sum = doc.lines.filter((l) => l.inTotal && l.amount !== null)
      .reduce((n, l) => n + (l.direction === "from-employee"
        ? -l.amount! : l.amount!), 0n);
    expect(sum).toBe(19170227n);
    expect(doc.total).toBe(19170227n);
    expect(doc.total).toBe(x.total);
    expect(doc.total).toBe(settlementTotal(x.total, INITIAL,
      x.employeeId));
    expect(doc.lines.find((l) => l.id === "gratuity")?.amount)
      .toBe(x.gratuity);
    expect(doc.lines.find((l) => l.id === "leave")?.amount)
      .toBe(x.leavePay);
  });

  it("is what the HR tab builds now, so it is not out of date", () => {
    // The tab's own derivation: default choice, the contract notice,
    // the days served read from the attendance record, the papers' wage.
    const r = resolveChoice(CHOICE_INITIAL, INITIAL.exitPolicy,
      noticeFor(INITIAL, x.employeeId));
    const served = servedFor(d, INITIAL, timeData, x.employeeId, r.period);
    expect(served.derivable).toBe(true);
    expect(served.served).toBe(doc.noticeServedDays);
    expect(r.period).toBe(doc.noticeDays);
    expect(r.choices).toEqual(doc.choices);
    const built = buildDoc({ route: doc.route, noticeDays: doc.noticeDays,
      noticeServedDays: served.served,
      wage: d.papers.contractSalary(x.employeeId),
      settlement: { gratuity: x.gratuity, leavePay: x.leavePay },
      dues: INITIAL.otherDues[x.employeeId], choices: doc.choices });
    expect(isStale(doc, built)).toBe(false);
    expect(built.lines).toEqual(doc.lines);
  });

  it("is plain data: JSON round-trips it and the saved story keeps it",
    () => {
      expect(() => JSON.stringify(INITIAL)).not.toThrow();
      expect(JSON.parse(JSON.stringify(INITIAL.settleDocs)))
        .toEqual(INITIAL.settleDocs);
      expect(stored.total).toBe("19170227");
      expect(plainDoc(doc)).toEqual(stored);
      const back = decodeStory(encodeStory(INITIAL), INITIAL);
      expect(back?.settleDocs).toEqual(INITIAL.settleDocs);
      expect(back?.nextSettleDoc).toBe(2);
    });

  it("has a unique id, and the next issue comes after it", () => {
    let s = seat(INITIAL, "hr");
    s = reduce(s, { type: "settle-doc-undo", id: SEED_DOC_ID });
    expect(stateOf(liveDoc(s, x.employeeId))).toBe("waiting");
    s = reduce(s, { type: "settle-doc-withdraw", id: SEED_DOC_ID });
    expect(liveDoc(s, x.employeeId)).toBeNull();
    const { id: _i, reference: _r, sign: _s, refusal: _f, withdrawn: _w,
      ...draft } = doc;
    s = reduce(s, { type: "settle-doc-issue", draft });
    const ids = s.settleDocs.map((y) => y.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(liveDoc(s, x.employeeId)?.reference).toBe("SD-2026-0002");
  });

  it("opens the cancellation step, as a signed document does", () => {
    expect(lockedBy("visa-cancel", INITIAL, x.employeeId)).toBeNull();
  });

  it("makes a PDF with its lines and its total", () => {
    const pdf = settlementDocPdf(d, doc);
    const table = pdf.sections[0]!.table!;
    expect(table.rows).toHaveLength(doc.lines.length);
    expect(table.total?.[3]).toEqual({ fils: 19170227n });
    expect(pdf.reference).toBe("SD-2026-0001");
  });
});

describe("no count moves for any seat", () => {
  const seats: [Role, string | null][] = [["hr", null], ["gm", null],
    ["manager", null], ["employee", null], ["it", null],
    ["employee", x.employeeId]];
  const counts = (s: DemoState) => {
    const c = { data: d, state: s };
    const v = asSeat(seatOf(s));
    const inbox = railFor(v).find((e) => e.id === "inbox");
    const area = registry().areas()
      .find((a) => a.id === "me.settlement-doc")!;
    return { todo: inboxTasks(d, s).filter((t) => !t.done).length,
      notes: inboxNotes(d, s).length, unread: unreadCount(d, s),
      waiting: waitingRows(d, s).total,
      badge: inbox === undefined ? null : railCount(inbox, v, c),
      area: area.count?.(c) ?? null,
      docTasks: exitDocTasks(d, s, meOf(d, s)).length };
  };

  for (const [role, meId] of seats) {
    it(`${role}${meId === null ? "" : ` (${meId})`}: as before`, () => {
      const seeded = counts(seat(INITIAL, role, meId));
      expect(seeded).toEqual(counts(seat(EMPTY, role, meId)));
      expect(seeded.docTasks).toBe(0);
      expect(seeded.area).toBeNull();
    });
  }

  it("HR still waits on 4 decisions, the GM still has 9 To-dos", () => {
    expect(waitingRows(d, seat(INITIAL, "hr")).total).toBe(4);
    expect(inboxTasks(d, seat(INITIAL, "gm")).filter((t) => !t.done))
      .toHaveLength(9);
  });

  it("the leaver sees their signed document and is asked nothing", () => {
    const s = seat(INITIAL, "employee", x.employeeId);
    expect(ownDoc(d, s)?.id).toBe(SEED_DOC_ID);
    expect(waitingForMe(d, s)).toBe(false);
    // Nobody else's own page shows it.
    for (const role of ["hr", "gm", "manager", "employee", "it"] as const) {
      expect(ownDoc(d, seat(INITIAL, role))).toBeNull();
    }
  });
});

describe("the seed follows the company", () => {
  it("is worked out from the company it is given", () => {
    expect(exitDocStart().settleDocs).toEqual(INITIAL.settleDocs);
  });
});
