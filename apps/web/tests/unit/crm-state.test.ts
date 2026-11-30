import { CRM_TEMPLATES, CrmTemplate } from "@payroll/contract";
import { afterEach, describe, expect, it } from "vitest";
import { crmAccess, type Seat } from "../../src/crm/access";
import type { CrmAction } from "../../src/crm/actions";
import { CRM_INITIAL, type CrmState } from "../../src/crm/model";
import {
  convertQuote,
  setSalesPort,
  stockAdvice,
  type SalesPort,
} from "../../src/crm/ports";
import { SEED_COMPANIES, SEED_LEADS, SEED_OPPS } from "../../src/crm/seed";
import { moveCheck, reduceCrm, type CrmHost } from "../../src/crm/state";
import { resolveTemplate } from "../../src/crm/templates";
import {
  attachmentsOf, eventsOf, nudgeQueue, quotesWaiting, renewalsDue, world,
} from "../../src/crm/world";

const TODAY = "2026-10-27";
type SeatBits = Pick<CrmHost, "role" | "seatGrants" | "readOnly">;
const seat = (role: SeatBits["role"], ...g: string[]): SeatBits =>
  ({ role, seatGrants: g as never, readOnly: false });
const HR = seat("hr");
const GM = seat("gm");
const MGR = seat("employee", "sales_manager");
const REP = seat("employee", "sales_rep");
const FIN = seat("employee", "finance_officer");
const host = (b: SeatBits, crm: CrmState = CRM_INITIAL): CrmHost =>
  ({ ...b, crm });
const as = (b: SeatBits, s: CrmHost): CrmHost => ({ ...s, ...b });
const go = (s: CrmHost, a: CrmAction): CrmHost => reduceCrm(s, a);
const ME = "emp-028";
const base = { by: ME, on: TODAY };

const leadIn = { id: "", name: "Palm Court Cafe", contactName: "Mina",
  email: "", phone: "", source: "website", offerType: "card",
  values: {}, note: "" };

const oppIn = { id: "", name: "Cafe cards", companyId: null,
  contactId: null, offerType: "card", value: 500_000, closeBy: "2026-12-01",
  values: {}, note: "", termMonths: null };

const line = (unit: number, qtyMilli = 1000, discountBp = 0) =>
  ({ offerType: "card", description: "Card set-up", qtyMilli, unit,
    discountBp });

function withOpp(): CrmHost {
  const s = go(host(HR), { type: "crm-opp-save", opp: oppIn, ...base });
  return s;
}

function withQuote(unit: number, by = ME): CrmHost {
  let s = withOpp();
  s = go(s, { type: "crm-quote-save", by, on: TODAY, quote: { id: "",
    oppId: "opp-0001", lines: [line(unit)], validUntil: "", note: "" } });
  return s;
}

afterEach(() => setSalesPort(null));

describe("crmAccess", () => {
  const acc = (b: SeatBits & { readOnly?: boolean }): string =>
    crmAccess({ role: b.role, grants: b.seatGrants, readOnly:
      b.readOnly ?? false } as Seat);
  it("maps each seat", () => {
    expect(acc(HR)).toBe("manager");
    expect(acc(GM)).toBe("manager");
    expect(acc(MGR)).toBe("manager");
    expect(acc(REP)).toBe("rep");
    expect(acc(FIN)).toBe("read");
    expect(acc(seat("employee", "accountant"))).toBe("read");
    expect(acc(seat("employee"))).toBe("none");
    expect(acc(seat("manager"))).toBe("none");
    expect(acc(seat("it", "sales_manager"))).toBe("none");
    expect(acc({ ...HR, readOnly: true })).toBe("none");
    expect(acc({ ...seat("employee", "sales_rep"), readOnly: true }))
      .toBe("none");
  });
});

describe("seat checks", () => {
  it("refuses a read seat and a seat with none", () => {
    for (const b of [FIN, seat("employee"), seat("it"),
      { ...HR, readOnly: true }]) {
      const s = host(b);
      expect(go(s, { type: "crm-lead-save", lead: leadIn, ...base }))
        .toBe(s);
    }
  });
  it("lets a rep work but not choose the template or sign off", () => {
    let s = host(REP);
    s = go(s, { type: "crm-lead-save", lead: leadIn, ...base });
    expect(s.crm.leads).toHaveLength(1);
    const t = go(s, { type: "crm-template-set", id: "generic", ...base });
    expect(t).toBe(s);
  });
  it("lets a rep change only their own records", () => {
    let s = host(REP);
    s = go(s, { type: "crm-lead-save", lead: leadIn, ...base });
    const other = go(s, { type: "crm-lead-save", lead: { ...leadIn,
      id: "lead-0001", name: "Changed" }, by: "emp-099", on: TODAY });
    expect(other).toBe(s);
    const mine = go(s, { type: "crm-lead-save", lead: { ...leadIn,
      id: "lead-0001", name: "Changed" }, ...base });
    expect(mine.crm.leads[0]!.name).toBe("Changed");
    const stranger = go(s, { type: "crm-lead-save", lead: { ...leadIn,
      id: "lead-s06", name: "X" }, by: "emp-099", on: TODAY });
    expect(stranger).toBe(s);
    const mgr = go(as(MGR, s), { type: "crm-lead-save", lead: { ...leadIn,
      id: "lead-s06", name: "By manager" }, by: ME, on: TODAY });
    expect(world(mgr.crm).leads.find((l) => l.id === "lead-s06")!.name)
      .toBe("By manager");
  });
});

describe("leads and conversion", () => {
  it("saves a lead with an id from the counter and a timeline line", () => {
    const s = go(host(HR), { type: "crm-lead-save", lead: leadIn, ...base });
    expect(s.crm.leads[0]!.id).toBe("lead-0001");
    expect(s.crm.leads[0]!.state).toBe("new");
    expect(eventsOf(world(s.crm), "lead", "lead-0001")[0]!.kind)
      .toBe("created");
  });
  it("refuses bad input", () => {
    const s = host(HR);
    const bad = [{ name: "  " }, { email: "not an email" },
      { phone: "call me" }, { source: "pigeon" }, { offerType: "boat" },
      { values: { nope: "x" } }];
    for (const b of bad) {
      expect(go(s, { type: "crm-lead-save", lead: { ...leadIn, ...b },
        ...base })).toBe(s);
    }
    expect(go(s, { type: "crm-lead-save", lead: leadIn, by: "",
      on: TODAY })).toBe(s);
    expect(go(s, { type: "crm-lead-save", lead: leadIn, by: ME,
      on: "2026-02-31" })).toBe(s);
  });
  it("converts into company, contact and opportunity", () => {
    let s = go(host(HR), { type: "crm-lead-save", lead: leadIn, ...base });
    s = go(s, { type: "crm-lead-convert", id: "lead-0001",
      oppName: "Cafe cards", value: 700_000, closeBy: "2026-12-01",
      ...base });
    const l = s.crm.leads[0]!;
    expect(l.state).toBe("converted");
    expect(s.crm.companies[0]!.name).toBe("Palm Court Cafe");
    expect(s.crm.contacts[0]!.companyId).toBe(l.companyId);
    expect(s.crm.opps[0]!).toMatchObject({ id: l.oppId, stage: "new",
      leadId: "lead-0001", value: 700_000 });
    const again = go(s, { type: "crm-lead-convert", id: "lead-0001",
      oppName: "x", value: 1, closeBy: "2026-12-01", ...base });
    expect(again).toBe(s);
  });
  it("needs a listed reason to disqualify", () => {
    const s = go(host(HR), { type: "crm-lead-save", lead: leadIn, ...base });
    const no = go(s, { type: "crm-lead-state", id: "lead-0001",
      state: "disqualified", reason: "because", ...base });
    expect(no).toBe(s);
    const ok = go(s, { type: "crm-lead-state", id: "lead-0001",
      state: "disqualified", reason: "no-response", ...base });
    expect(ok.crm.leads[0]!).toMatchObject({ state: "disqualified",
      reason: "no-response" });
  });
});

describe("opportunities, gates and renewals", () => {
  it("refuses bad amounts and dates", () => {
    const s = host(HR);
    for (const o of [{ value: -1 }, { value: 1.5 },
      { value: 2e12 }, { value: Number.NaN }, { closeBy: "soon" },
      { name: "" }, { termMonths: 0 }, { termMonths: 121 },
      { offerType: "boat" }, { companyId: "comp-none" }]) {
      expect(go(s, { type: "crm-opp-save", opp: { ...oppIn, ...o },
        ...base })).toBe(s);
    }
  });
  it("blocks a move until the checklist is held", () => {
    const s0 = go(host(HR), { type: "crm-opp-save", opp: oppIn, ...base });
    const id = "opp-0001";
    const gate = moveCheck(s0.crm, id, "application");
    expect(gate).toMatchObject({ ok: false, missingAttachments:
      ["application-form", "identity-seen"] });
    expect(go(s0, { type: "crm-opp-move", id, stage: "application",
      lostReason: "", ...base })).toBe(s0);
    let s = s0;
    for (const kind of ["application-form", "identity-seen"]) {
      s = go(s, { type: "crm-attach", recordKind: "opportunity",
        recordId: id, kind, name: `${kind}.pdf`, ...base });
    }
    expect(moveCheck(s.crm, id, "application").ok).toBe(true);
    s = go(s, { type: "crm-opp-move", id, stage: "application",
      lostReason: "", ...base });
    expect(s.crm.opps[0]!.stage).toBe("application");
    expect(attachmentsOf(world(s.crm), "opportunity", id)).toHaveLength(2);
  });
  it("blocks a stage that wants a custom field", () => {
    const s = go(host(HR), { type: "crm-opp-save", opp: oppIn, ...base });
    expect(moveCheck(s.crm, "opp-0001", "meeting")).toMatchObject({
      ok: false, missingFields: ["salary-band"] });
    const f = go(s, { type: "crm-opp-save", opp: { ...oppIn,
      id: "opp-0001", values: { "salary-band": "band-b" } }, ...base });
    expect(moveCheck(f.crm, "opp-0001", "meeting").ok).toBe(true);
  });
  it("needs a lost reason and stamps closedOn", () => {
    const s = go(host(HR), { type: "crm-opp-save", opp: oppIn, ...base });
    const id = "opp-0001";
    expect(go(s, { type: "crm-opp-move", id, stage: "lost",
      lostReason: "", ...base })).toBe(s);
    expect(go(s, { type: "crm-opp-move", id, stage: "lost",
      lostReason: "made-up", ...base })).toBe(s);
    const l = go(s, { type: "crm-opp-move", id, stage: "lost",
      lostReason: "other-bank", ...base });
    expect(l.crm.opps[0]!).toMatchObject({ stage: "lost",
      lostReason: "other-bank", closedOn: TODAY });
    const back = go(l, { type: "crm-opp-move", id, stage: "new",
      lostReason: "", ...base });
    expect(back.crm.opps[0]!).toMatchObject({ lostReason: "",
      closedOn: null });
  });
  it("makes a renewal on won and takes it away on leaving won", () => {
    let s = go(host(HR), { type: "crm-opp-save", opp: { ...oppIn,
      termMonths: 24 }, ...base });
    const id = "opp-0001";
    s = go(s, { type: "crm-attach", recordKind: "opportunity",
      recordId: id, kind: "signed-offer", name: "offer.pdf", ...base });
    s = go(s, { type: "crm-opp-move", id, stage: "won", lostReason: "",
      ...base });
    expect(s.crm.renewals).toHaveLength(1);
    expect(s.crm.renewals[0]!).toMatchObject({ oppId: id,
      dueOn: "2028-10-27", remindOn: "2028-09-27", state: "open" });
    const back = go(s, { type: "crm-opp-move", id, stage: "contacted",
      lostReason: "", ...base });
    expect(back.crm.renewals).toHaveLength(0);
    expect(world(back.crm).renewals.filter((r) => r.oppId === id))
      .toHaveLength(0);
  });
  it("falls back to the offer type's term, then the rule's", () => {
    let s = go(host(HR), { type: "crm-opp-save", opp: oppIn, ...base });
    s = go(s, { type: "crm-attach", recordKind: "opportunity",
      recordId: "opp-0001", kind: "signed-offer", name: "o.pdf", ...base });
    s = go(s, { type: "crm-opp-move", id: "opp-0001", stage: "won",
      lostReason: "", ...base });
    expect(s.crm.renewals[0]!.dueOn).toBe("2027-10-27");
  });
  it("moving a seeded won opportunity out of won hides its renewal", () => {
    const s = go(host(HR), { type: "crm-opp-move", id: "opp-s7",
      stage: "contacted", lostReason: "", ...base });
    expect(world(s.crm).renewals.some((r) => r.id === "ren-s1"))
      .toBe(false);
    expect(world(host(HR).crm).renewals.some((r) => r.id === "ren-s1"))
      .toBe(true);
  });
  it("starts and closes a renewal", () => {
    let s = go(host(HR), { type: "crm-renewal-start", id: "ren-s1",
      ...base });
    const r = world(s.crm).renewals.find((x) => x.id === "ren-s1")!;
    const o = world(s.crm).opps.find((x) => x.id === r.renewalOppId)!;
    expect(o).toMatchObject({ renewsOppId: "opp-s7", stage: "new",
      value: SEED_OPPS.find((x) => x.id === "opp-s7")!.value });
    expect(go(s, { type: "crm-renewal-start", id: "ren-s1", ...base }))
      .toBe(s);
    s = go(s, { type: "crm-renewal-close", id: "ren-s1",
      verdict: "renewed", ...base });
    expect(world(s.crm).renewals.find((x) => x.id === "ren-s1")!.state)
      .toBe("renewed");
  });
  it("winning the renewal opportunity marks the renewal renewed", () => {
    let s = go(host(HR), { type: "crm-renewal-start", id: "ren-s1",
      ...base });
    const oid = world(s.crm).renewals[0]!.renewalOppId!;
    s = go(s, { type: "crm-attach", recordKind: "opportunity",
      recordId: oid, kind: "signed-offer", name: "o.pdf", ...base });
    s = go(s, { type: "crm-opp-move", id: oid, stage: "won",
      lostReason: "", ...base });
    expect(world(s.crm).renewals.find((x) => x.id === "ren-s1")!.state)
      .toBe("renewed");
  });
  it("sees the seeded renewal inside 30 days of the clock", () => {
    const due = renewalsDue(world(CRM_INITIAL), TODAY);
    expect(due.map((r) => r.id)).toEqual(["ren-s1"]);
  });
});

describe("activities, files and notes", () => {
  it("adds, completes and reopens an activity", () => {
    let s = go(host(HR), { type: "crm-activity-add", ...base, activity: {
      type: "call", kind: "call", subject: "Ring", note: "",
      recordKind: "lead", recordId: "lead-s06", owner: ME,
      due: "2026-11-01" } });
    const id = s.crm.activities[0]!.id;
    expect(id).toBe("act-0001");
    s = go(s, { type: "crm-activity-done", id, ...base });
    expect(s.crm.activities[0]!.doneOn).toBe(TODAY);
    expect(go(s, { type: "crm-activity-done", id, ...base })).toBe(s);
    s = go(s, { type: "crm-activity-reopen", id, ...base });
    expect(s.crm.activities[0]!.doneOn).toBeNull();
  });
  it("refuses a bad activity", () => {
    const s = host(HR);
    const a = { type: "call", kind: "call" as const, subject: "x",
      note: "", recordKind: "lead" as const, recordId: "lead-s06",
      owner: ME, due: null };
    for (const x of [{ type: "fax" }, { subject: " " },
      { recordId: "lead-none" }, { due: "tomorrow" }]) {
      expect(go(s, { type: "crm-activity-add", activity: { ...a, ...x },
        ...base })).toBe(s);
    }
  });
  it("keeps notes and files on the timeline; seeded files stay", () => {
    let s = go(host(HR), { type: "crm-note", recordKind: "opportunity",
      recordId: "opp-s1", text: "  Spoke to client ", ...base });
    s = go(s, { type: "crm-attach", recordKind: "opportunity",
      recordId: "opp-s1", kind: "salary-letter", name: "x.pdf", ...base });
    const ev = eventsOf(world(s.crm), "opportunity", "opp-s1");
    expect(ev.slice(0, 2).map((e) => e.kind).sort())
      .toEqual(["attached", "note"]);
    expect(go(s, { type: "crm-detach", id: "att-s01", ...base })).toBe(s);
    const id = s.crm.attachments[0]!.id;
    const d = go(s, { type: "crm-detach", id, ...base });
    expect(d.crm.attachments).toHaveLength(0);
    expect(go(s, { type: "crm-note", recordKind: "lead",
      recordId: "nope", text: "x", ...base })).toBe(s);
    expect(go(s, { type: "crm-attach", recordKind: "lead",
      recordId: "lead-s06", kind: "made-up", name: "x", ...base })).toBe(s);
  });
});

describe("quotations", () => {
  it("saves version 1 with a ref and edits the draft in place", () => {
    let s = withQuote(100_000);
    const q = s.crm.quotes[0]!;
    expect(q).toMatchObject({ id: "quote-0001", ref: "Q-0001",
      state: "draft", oppId: "opp-0001" });
    expect(q.current.n).toBe(1);
    s = go(s, { type: "crm-quote-save", ...base, quote: { id: q.id,
      oppId: "ignored", lines: [line(200_000)], validUntil: "2026-12-31",
      note: "n" } });
    expect(s.crm.quotes).toHaveLength(1);
    expect(s.crm.quotes[0]!.current).toMatchObject({ n: 1,
      validUntil: "2026-12-31" });
    expect(s.crm.quotes[0]!.current.lines[0]!.unit).toBe(200_000);
  });
  it("refuses bad lines", () => {
    const s = withOpp();
    const bad = [line(-1), line(1.5), line(100, 0), line(100, 1.5),
      line(100, 1000, 10_001), line(2e12), { ...line(100),
        offerType: "boat" }, { ...line(100), description: " " }];
    for (const l of bad) {
      expect(go(s, { type: "crm-quote-save", ...base, quote: { id: "",
        oppId: "opp-0001", lines: [l], validUntil: "", note: "" } }))
        .toBe(s);
    }
    expect(go(s, { type: "crm-quote-save", ...base, quote: { id: "",
      oppId: "opp-0001", lines: [], validUntil: "", note: "" } })).toBe(s);
    expect(go(s, { type: "crm-quote-save", ...base, quote: { id: "",
      oppId: "opp-none", lines: [line(1)], validUntil: "", note: "" } }))
      .toBe(s);
    expect(go(s, { type: "crm-quote-save", ...base, quote: { id: "",
      oppId: "opp-0001", lines: [line(1)], validUntil: "2020-01-01",
      note: "" } })).toBe(s);
  });
  it("goes straight to signed off below the first tier", () => {
    const s = go(withQuote(100_000), { type: "crm-quote-submit",
      id: "quote-0001", ...base });
    expect(s.crm.quotes[0]!).toMatchObject({ state: "signed-off",
      needs: null, decidedBy: null });
  });
  it("waits for a second person above the tier", () => {
    let s = go(withQuote(6_000_000), { type: "crm-quote-submit",
      id: "quote-0001", ...base });
    expect(s.crm.quotes[0]!).toMatchObject({ state: "waiting",
      needs: "sales_manager" });
    expect(quotesWaiting(world(s.crm), ME, { role: "hr", grants: [],
      readOnly: false }).map((q) => q.id)).not.toContain("quote-0001");
    const other = { role: "hr" as const, grants: [], readOnly: false };
    expect(quotesWaiting(world(s.crm), "emp-001", other).map((q) =>
      q.id)).toContain("quote-0001");
    // Never the maker.
    expect(go(s, { type: "crm-quote-decide", id: "quote-0001",
      verdict: "sign-off", reason: "", ...base })).toBe(s);
    // A rep cannot sign off.
    expect(go(as(REP, s), { type: "crm-quote-decide", id: "quote-0001",
      verdict: "sign-off", reason: "", by: "emp-001", on: TODAY }).crm)
      .toBe(s.crm);
    // A decline needs a reason.
    expect(go(as(MGR, s), { type: "crm-quote-decide", id: "quote-0001",
      verdict: "decline", reason: "", by: "emp-001", on: TODAY }).crm)
      .toBe(s.crm);
    s = go(as(MGR, s), { type: "crm-quote-decide", id: "quote-0001",
      verdict: "sign-off", reason: "", by: "emp-001", on: TODAY });
    expect(s.crm.quotes[0]!).toMatchObject({ state: "signed-off",
      decidedBy: "emp-001" });
  });
  it("needs the General manager above the second tier", () => {
    let s = go(withQuote(60_000_000), { type: "crm-quote-submit",
      id: "quote-0001", ...base });
    expect(s.crm.quotes[0]!.needs).toBe("gm");
    expect(go(as(MGR, s), { type: "crm-quote-decide", id: "quote-0001",
      verdict: "sign-off", reason: "", by: "emp-002", on: TODAY }).crm)
      .toBe(s.crm);
    s = go(as(GM, s), { type: "crm-quote-decide", id: "quote-0001",
      verdict: "decline", reason: "Too large", by: "emp-001", on: TODAY });
    expect(s.crm.quotes[0]!).toMatchObject({ state: "declined",
      decideReason: "Too large" });
  });
  it("takes back, sends, answers and revises", () => {
    let s = go(withQuote(6_000_000), { type: "crm-quote-submit",
      id: "quote-0001", ...base });
    s = go(s, { type: "crm-quote-takeback", id: "quote-0001", ...base });
    expect(s.crm.quotes[0]!.state).toBe("draft");
    expect(go(s, { type: "crm-quote-send", id: "quote-0001", ...base }))
      .toBe(s);
    s = go(s, { type: "crm-quote-submit", id: "quote-0001", ...base });
    s = go(as(MGR, s), { type: "crm-quote-decide", id: "quote-0001",
      verdict: "sign-off", reason: "", by: "emp-001", on: TODAY });
    s = go(s, { type: "crm-quote-send", id: "quote-0001", ...base });
    expect(s.crm.quotes[0]!).toMatchObject({ state: "sent",
      sentOn: TODAY });
    const r = go(s, { type: "crm-quote-revise", id: "quote-0001",
      ...base });
    expect(r.crm.quotes[0]!).toMatchObject({ state: "draft",
      sentOn: null, needs: null });
    expect(r.crm.quotes[0]!.current.n).toBe(2);
    expect(r.crm.quotes[0]!.history.map((h) => h.n)).toEqual([1]);
    const a = go(s, { type: "crm-quote-answer", id: "quote-0001",
      verdict: "accepted", ...base });
    expect(a.crm.quotes[0]!).toMatchObject({ state: "accepted",
      answeredOn: TODAY });
    expect(go(a, { type: "crm-quote-revise", id: "quote-0001", ...base }))
      .toBe(a);
  });
  it("holds a send until the required files are on the quote", () => {
    let s = go(host(HR), { type: "crm-template-edit", ...base, edits: {
      quote: { ...resolveTemplate(CRM_INITIAL).quote,
        sendRequires: ["signed-offer"] } } });
    s = go(go(s, { type: "crm-opp-save", opp: oppIn, ...base }), {
      type: "crm-quote-save", ...base, quote: { id: "",
        oppId: "opp-0001", lines: [line(100)], validUntil: "", note: "" } });
    s = go(s, { type: "crm-quote-submit", id: "quote-0001", ...base });
    expect(go(s, { type: "crm-quote-send", id: "quote-0001", ...base }))
      .toBe(s);
    s = go(s, { type: "crm-attach", recordKind: "quote",
      recordId: "quote-0001", kind: "signed-offer", name: "x.pdf",
      ...base });
    s = go(s, { type: "crm-quote-send", id: "quote-0001", ...base });
    expect(s.crm.quotes[0]!.state).toBe("sent");
  });
  function accepted(): CrmHost {
    let s = go(withQuote(100_000), { type: "crm-quote-submit",
      id: "quote-0001", ...base });
    s = go(s, { type: "crm-quote-send", id: "quote-0001", ...base });
    return go(s, { type: "crm-quote-answer", id: "quote-0001",
      verdict: "accepted", ...base });
  }
  it("converts through the fallback port when sales is off", () => {
    expect(go(withQuote(100), { type: "crm-quote-convert",
      id: "quote-0001", ...base }).crm.quotes[0]!.state).toBe("draft");
    const s = go(accepted(), { type: "crm-quote-convert",
      id: "quote-0001", ...base });
    const q = s.crm.quotes[0]!;
    expect(q.state).toBe("converted");
    expect(s.crm.customers).toHaveLength(1);
    expect(s.crm.invoiceDrafts[0]!).toMatchObject({ quoteId: q.id,
      customerId: s.crm.customers[0]!.id, total: 105_000 });
    expect(q.invoiceDraftId).toBe(s.crm.invoiceDrafts[0]!.id);
  });
  it("converts through the sales port when it is on", () => {
    const calls: string[] = [];
    const port: SalesPort = { available: () => true,
      createCustomer: (c) => { calls.push(`c:${c.name}`);
        return { customerId: "cus-77" }; },
      createInvoiceDraft: (q) => { calls.push(`i:${q.customerId}`);
        return { invoiceId: "inv-9" }; } };
    setSalesPort(port);
    const s = go(accepted(), { type: "crm-quote-convert",
      id: "quote-0001", ...base });
    expect(calls).toEqual(["c:Cafe cards", "i:cus-77"]);
    expect(s.crm.quotes[0]!).toMatchObject({ customerId: "cus-77",
      invoiceDraftId: "inv-9", state: "converted" });
    expect(s.crm.customers).toHaveLength(0);
    expect(s.crm.invoiceDrafts).toHaveLength(0);
  });
  it("the pure convert and stock helpers work on and off", () => {
    const i = { quoteId: "q", ref: "Q-1", companyId: "c",
      knownCustomerId: "cus-1", name: "N", trn: "", lines: [],
      vatPercent: 5, total: 10, ids: { customer: "cust-1", draft: "d-1" },
      by: "u", on: TODAY };
    expect(convertQuote(i, null)).toMatchObject({ customerId: "cus-1",
      customer: null, via: "fallback" });
    expect(convertQuote({ ...i, knownCustomerId: null }, {
      available: () => false, createCustomer: () => ({ customerId: "x" }),
      createInvoiceDraft: () => ({ invoiceId: "y" }) }).customerId)
      .toBe("cust-1");
    const ln = { offerType: "card", description: "d", qtyMilli: 5000 };
    expect(stockAdvice([ln], null)).toEqual([null]);
    expect(stockAdvice([ln], { check: () => ({ available: 3 }) }))
      .toEqual([{ available: 3, short: true }]);
    expect(stockAdvice([ln], { check: () => null })).toEqual([null]);
  });
});

describe("nudges", () => {
  it("is due on the seeded sent quotation and logs through the reducer",
    () => {
      const tpl = resolveTemplate(CRM_INITIAL);
      expect(nudgeQueue(world(CRM_INITIAL), tpl, TODAY).map((x) =>
        x.quote.id)).toEqual(["quote-s1"]);
      let s = as(REP, host(HR));
      expect(go(s, { type: "crm-nudge-send", quoteId: "quote-s1",
        by: "emp-099", on: TODAY }).crm).toBe(s.crm);
      s = go(s, { type: "crm-nudge-send", quoteId: "quote-s1",
        by: "emp-014", on: TODAY });
      const q = world(s.crm).quotes.find((x) => x.id === "quote-s1")!;
      expect(q.nudges).toEqual(["2026-10-17", TODAY]);
      expect(s.crm.activities[0]!).toMatchObject({ origin: "nudge",
        kind: "task", due: TODAY, owner: "emp-014",
        recordId: "quote-s1" });
      expect(s.crm.messages[0]!.text).toContain("Demo channel");
      expect(go(s, { type: "crm-nudge-send", quoteId: "quote-s1",
        by: "emp-014", on: TODAY })).toBe(s);
      expect(go(s, { type: "crm-nudge-send", quoteId: "quote-s1",
        by: "emp-014", on: "2026-10-30" }).crm.quotes[0]!.nudges)
        .toEqual(["2026-10-17", TODAY, "2026-10-30"]);
    });
  it("does nothing when the rule is off or the quote is not sent", () => {
    const off = go(host(HR), { type: "crm-template-edit", ...base,
      edits: { nudge: { enabled: false, afterDays: 3, everyDays: 3,
        max: 3 } } });
    expect(go(off, { type: "crm-nudge-send", quoteId: "quote-s1",
      ...base })).toBe(off);
    const s = host(HR);
    expect(go(s, { type: "crm-nudge-send", quoteId: "quote-s2", ...base }))
      .toBe(s);
  });
});

describe("templates", () => {
  it("falls back to generic and applies edits", () => {
    const odd = { ...CRM_INITIAL, settings: { templateId: "nope",
      edits: null } };
    expect(resolveTemplate(odd).id).toBe("generic");
    const stages = resolveTemplate(CRM_INITIAL).stages;
    const ed = { ...CRM_INITIAL, settings: { templateId: "bank-products",
      edits: { stages: stages.map((x) => x.id === "new" ? { ...x,
        label: { en: "Fresh", ar: "جديد" } } : x) } } };
    expect(resolveTemplate(ed).stages[0]!.label.en).toBe("Fresh");
    expect(resolveTemplate(ed).id).toBe("bank-products");
  });
  it("refuses an edit that breaks the template or orphans a stage", () => {
    const s = host(HR);
    const stages = resolveTemplate(CRM_INITIAL).stages;
    expect(go(s, { type: "crm-template-edit", ...base, edits: { stages:
      stages.filter((x) => x.kind !== "won") } })).toBe(s);
    expect(go(s, { type: "crm-template-edit", ...base, edits: { stages:
      stages.filter((x) => x.id !== "meeting") } })).toBe(s);
    expect(go(as(REP, s), { type: "crm-template-edit", ...base,
      edits: null }).crm).toBe(s.crm);
  });
  it("runs a fifth template added as pure data", () => {
    const generic = CRM_TEMPLATES.find((t) => t.id === "generic")!;
    const fifth = CrmTemplate.parse({ ...generic, id: "legal-retainers",
      name: { en: "Retainers", ar: "اتفاقيات" } });
    let s = go(host(HR), { type: "crm-template-add", template: fifth,
      ...base });
    expect(s.crm.customTemplates).toHaveLength(1);
    expect(go(s, { type: "crm-template-add", template: fifth, ...base }))
      .toBe(s);
    s = go(s, { type: "crm-template-set", id: "legal-retainers", ...base });
    const tpl = resolveTemplate(s.crm);
    expect(tpl.id).toBe("legal-retainers");
    const src = tpl.leadSources[0]!.id;
    const off = tpl.offerTypes[0]!.id;
    s = go(s, { type: "crm-lead-save", ...base, lead: { ...leadIn,
      source: src, offerType: off } });
    s = go(s, { type: "crm-lead-convert", id: "lead-0001", oppName: "R",
      value: 1000, closeBy: "2026-12-01", ...base });
    expect(s.crm.opps[0]!.stage).toBe(tpl.stages[0]!.id);
  });
});

describe("world", () => {
  it("has the seed in front and lets state rows replace seed rows", () => {
    const w = world(CRM_INITIAL);
    expect(w.leads).toHaveLength(SEED_LEADS.length);
    expect(w.companies).toHaveLength(SEED_COMPANIES.length);
    const s = go(host(HR), { type: "crm-lead-save", lead: leadIn, ...base });
    const w2 = world(s.crm);
    expect(w2.leads.at(-1)!.id).toBe("lead-0001");
    expect(w2.leads.slice(0, 8).map((l) => l.id))
      .toEqual(SEED_LEADS.map((l) => l.id));
    const e = go(s, { type: "crm-lead-state", id: "lead-s06",
      state: "working", reason: "", by: "emp-015", on: TODAY });
    expect(world(e.crm).leads).toHaveLength(9);
    expect(world(e.crm).leads.find((l) => l.id === "lead-s06")!.state)
      .toBe("working");
  });
});
