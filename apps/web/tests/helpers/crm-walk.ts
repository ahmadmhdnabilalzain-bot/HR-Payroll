import type { CrmTemplate } from "@payroll/contract";
import {
  addDays,
  addMonths,
  nudgeSchedule,
  quoteRoute,
  quoteValidUntil,
  renewalDates,
} from "@payroll/engine/crm";
import { expect } from "vitest";
import type { CrmAction } from "../../src/crm/actions";
import { CRM_INITIAL, type CrmState } from "../../src/crm/model";
import { moveCheck, reduceCrm, type CrmHost } from "../../src/crm/state";
import { resolveTemplate } from "../../src/crm/templates";
import { quoteTotal, world } from "../../src/crm/world";

/** Shared by the CRM proof tests: seats, a host and one full sale. */
export type SeatBits = Pick<CrmHost, "role" | "seatGrants" | "readOnly">;
export const seatOf = (role: SeatBits["role"], ...g: string[]): SeatBits =>
  ({ role, seatGrants: g as never, readOnly: false });
export const HR = seatOf("hr");
export const MGR = seatOf("employee", "sales_manager");
export const GM = seatOf("gm");

export const ME = "emp-028";
export const SECOND = "emp-001";
export const GM_ID = "emp-002";

export const host = (b: SeatBits, crm: CrmState = CRM_INITIAL): CrmHost =>
  ({ ...b, crm });
export const as = (b: SeatBits, s: CrmHost): CrmHost => ({ ...s, ...b });
export const go = (s: CrmHost, a: CrmAction): CrmHost => reduceCrm(s, a);

type Field = CrmTemplate["fields"][number];

/** A value that suits a template field, whatever its type. */
export function fieldValue(f: Field): string | number {
  switch (f.type) {
    case "text": return "Sample";
    case "number": return 3;
    case "money": return 250_000;
    case "date": return "2026-12-15";
    case "choice": return f.options[0]!.value;
  }
}

export const valuesFor = (t: CrmTemplate, kind: "lead" | "opportunity"):
  Record<string, string | number> => Object.fromEntries(t.fields
  .filter((f) => f.appliesTo === "both" || f.appliesTo === kind)
  .map((f) => [f.key, fieldValue(f)]));

export interface Walked {
  s: CrmHost;
  tpl: CrmTemplate;
  oppId: string;
  leadId: string;
  /** Stage ids where the gate refused the first try. */
  refused: string[];
  /** Stages entered, in order. */
  entered: string[];
  wonOn: string;
  offerId: string;
  quoteId: string;
  sentOn: string;
  nudgedOn: string[];
  /** The day after the whole walk. */
  last: string;
}

/**
 * One sale from a lead to a customer and an invoice draft, driven only
 * by the template in force. The sales port is whatever is set (none:
 * the fallback). No template id and no stage id appears in this code.
 */
export function walk(s0: CrmHost, day0 = "2026-10-27"): Walked {
  let s = s0;
  let day = day0;
  const next = (n: number): string => (day = addDays(day, n));
  const tpl = resolveTemplate(s.crm);
  const offer = tpl.offerTypes.find((o) => o.termMonths !== null) ??
    tpl.offerTypes[0]!;
  // 1. A lead, with the template's own custom fields.
  s = go(s, { type: "crm-lead-save", by: ME, on: day, lead: { id: "",
    name: "Harbour Client", contactName: "Sara", email: "", phone: "",
    source: tpl.leadSources[0]!.id, offerType: offer.id,
    values: valuesFor(tpl, "lead"), note: "" } });
  const lead = s.crm.leads.at(-1)!;
  expect(lead.values).toEqual(valuesFor(tpl, "lead"));
  // 2. Qualified, then converted at the first open stage.
  s = go(s, { type: "crm-lead-state", id: lead.id, state: "qualified",
    reason: "", by: ME, on: next(1) });
  expect(s.crm.leads.at(-1)!.state).toBe("qualified");
  s = go(s, { type: "crm-lead-convert", id: lead.id, oppName: "Deal",
    value: 1_000_000, closeBy: addDays(day, 60), by: ME, on: next(1) });
  const oppId = s.crm.leads.at(-1)!.oppId!;
  const first = tpl.stages.find((x) => x.kind === "open")!;
  expect(s.crm.opps.at(-1)!.stage).toBe(first.id);
  // 3. Through the open stages, then won; the gate is the template's.
  const refused: string[] = [];
  const entered: string[] = [];
  const path = [...tpl.stages.filter((x) => x.kind === "open").slice(1),
    tpl.stages.find((x) => x.kind === "won")!];
  for (const st of path) {
    const mv = (): CrmAction => ({ type: "crm-opp-move", id: oppId,
      stage: st.id, lostReason: "", by: ME, on: next(7) });
    const gate = moveCheck(s.crm, oppId, st.id);
    if (!gate.ok) {
      expect(go(s, mv())).toBe(s);
      refused.push(st.id);
      for (const k of gate.missingAttachments) {
        s = go(s, { type: "crm-attach", recordKind: "opportunity",
          recordId: oppId, kind: k, name: `${k}.pdf`, by: ME, on: day });
      }
      if (gate.missingFields.length > 0) {
        const o = s.crm.opps.find((x) => x.id === oppId)!;
        const values = { ...o.values };
        for (const k of gate.missingFields) {
          values[k] = fieldValue(tpl.fields.find((f) => f.key === k)!);
        }
        s = go(s, { type: "crm-opp-save", by: ME, on: day, opp: { id: o.id,
          name: o.name, companyId: o.companyId, contactId: o.contactId,
          offerType: o.offerType, value: o.value, closeBy: o.closeBy,
          values, note: o.note, termMonths: o.termMonths } });
      }
      expect(moveCheck(s.crm, oppId, st.id).ok).toBe(true);
    }
    s = go(s, mv());
    expect(s.crm.opps.find((x) => x.id === oppId)!.stage).toBe(st.id);
    entered.push(st.id);
  }
  const wonOn = day;
  // 4. A quotation: sign-off by a second person per the template.
  const tier = tpl.quote.tiers[0]!;
  s = go(s, { type: "crm-quote-save", by: ME, on: next(1), quote: { id: "",
    oppId, validUntil: "", note: "", lines: [{ offerType: offer.id,
      description: "Package", qtyMilli: 1000, unit: tier.minTotal,
      discountBp: 0 }] } });
  const quoteId = s.crm.quotes.at(-1)!.id;
  expect(s.crm.quotes.at(-1)!.current.validUntil).toBe(
    quoteValidUntil(day, tpl.quote.validityDays));
  s = go(s, { type: "crm-quote-submit", id: quoteId, by: ME, on: day });
  const q1 = s.crm.quotes.at(-1)!;
  expect(q1.needs).toBe(quoteRoute(quoteTotal(q1, tpl).total,
    tpl.quote.tiers));
  expect(q1).toMatchObject({ state: "waiting", needs: tier.role });
  expect(go(as(MGR, s), { type: "crm-quote-decide", id: quoteId,
    verdict: "sign-off", reason: "", by: ME, on: day }).crm).toBe(s.crm);
  s = as(HR, go(as(MGR, s), { type: "crm-quote-decide", id: quoteId,
    verdict: "sign-off", reason: "", by: SECOND, on: day }));
  expect(s.crm.quotes.at(-1)).toMatchObject({ state: "signed-off",
    decidedBy: SECOND });
  // 5. Sent (with what the template requires), nudged by ITS rule.
  const send = (on: string): CrmAction => ({ type: "crm-quote-send",
    id: quoteId, by: ME, on });
  const sentOn = next(1);
  if (tpl.quote.sendRequires.length > 0) {
    expect(go(s, send(sentOn))).toBe(s);
    for (const k of tpl.quote.sendRequires) {
      s = go(s, { type: "crm-attach", recordKind: "quote",
        recordId: quoteId, kind: k, name: `${k}.pdf`, by: ME, on: sentOn });
    }
  }
  s = go(s, send(sentOn));
  expect(s.crm.quotes.at(-1)!.state).toBe("sent");
  const rule = tpl.nudge;
  const nudge = (on: string): CrmAction => ({ type: "crm-nudge-send",
    quoteId, by: ME, on });
  const nudgedOn: string[] = [];
  const due = (): string => nudgedOn.length === 0
    ? addDays(sentOn, rule.afterDays)
    : addDays(nudgedOn.at(-1)!, rule.everyDays);
  for (let n = 0; n < Math.min(rule.max, 2); n += 1) {
    const at = due();
    expect(nudgeSchedule(s.crm.quotes.at(-1)!, rule, addDays(at, -1)).due)
      .toBe(false);
    expect(go(s, nudge(addDays(at, -1)))).toBe(s);
    s = go(s, nudge(at));
    nudgedOn.push(at);
    expect(s.crm.quotes.at(-1)!.nudges).toEqual(nudgedOn);
    day = at;
  }
  // 6. Answered, then a customer and an invoice DRAFT.
  s = go(s, { type: "crm-quote-answer", id: quoteId, verdict: "accepted",
    by: ME, on: next(1) });
  s = go(s, { type: "crm-quote-convert", id: quoteId, by: ME,
    on: day });
  expect(s.crm.quotes.at(-1)!.state).toBe("converted");
  return { s, tpl, oppId, leadId: lead.id, refused, entered, wonOn,
    offerId: offer.id, quoteId, sentOn, nudgedOn, last: day };
}

/** The renewal the template's rule makes for a won opportunity, or
 * null when the rule is off or no term applies. */
export function expectedRenewal(w: Walked): { dueOn: string;
  remindOn: string } | null {
  const o = w.s.crm.opps.find((x) => x.id === w.oppId)!;
  const term = o.termMonths ?? w.tpl.offerTypes.find((x) =>
    x.id === o.offerType)?.termMonths ?? w.tpl.renewal.termMonths;
  if (!w.tpl.renewal.enabled || term === null) return null;
  const r = renewalDates(w.wonOn, term, w.tpl.renewal.remindDaysBefore);
  expect(r.dueOn).toBe(addMonths(w.wonOn, term));
  return r;
}

export const rows = (s: CrmHost) => world(s.crm);
