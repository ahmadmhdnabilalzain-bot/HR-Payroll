import { CRM_TEMPLATES, CrmTemplate } from "@payroll/contract";
import { addDays, addMonths, daysBetween } from "@payroll/engine/crm";
import { afterEach, describe, expect, it } from "vitest";
import { setSalesPort, setStockPort } from "../../src/crm/ports";
import { renewalRows } from "../../src/crm/renewal-view";
import type { Crm } from "../../src/crm/useCrm";
import { moveCheck } from "../../src/crm/state";
import { resolveTemplate } from "../../src/crm/templates";
import { world } from "../../src/crm/world";
import {
  GM, GM_ID, HR, MGR, ME, SECOND, as, expectedRenewal, go, host, walk,
} from "../helpers/crm-walk";

afterEach(() => { setSalesPort(null); setStockPort(null); });

const w = (en: string, ar: string) => ({ en, ar });
const AED = 100;

/**
 * A FIFTH template, as pure data. Nothing under src/crm or packages
 * knows its id, its stages or its words: the whole sale runs on it.
 */
const RECRUITMENT: CrmTemplate = {
  id: "recruitment-agency", version: 1,
  name: w("Recruitment agency", "وكالة توظيف"),
  description: w("Search mandates and placements.", "مهام بحث وتوظيف."),
  vocabulary: {
    lead: w("Vacancy lead", "فرصة شاغر"),
    leads: w("Vacancy leads", "فرص الشواغر"),
    opportunity: w("Search", "بحث"), opportunities: w("Searches", "بحوث"),
    offer: w("Mandate", "تكليف"), quote: w("Fee proposal", "عرض أتعاب"),
    quotes: w("Fee proposals", "عروض الأتعاب"),
    renewal: w("Retainer review", "مراجعة الاحتفاظ"),
    renewals: w("Retainer reviews", "مراجعات الاحتفاظ"),
    customer: w("Employer", "جهة التوظيف"),
  },
  stages: [
    { id: "intake", label: w("Intake", "استقبال"), probability: 10,
      kind: "open", requiredAttachments: [], requiredFields: [] },
    { id: "shortlist", label: w("Shortlist", "قائمة مختصرة"),
      probability: 35, kind: "open", requiredAttachments: ["job-spec"],
      requiredFields: ["role-title"] },
    { id: "interviews", label: w("Interviews", "مقابلات"),
      probability: 60, kind: "open", requiredAttachments: [],
      requiredFields: ["salary-offered"] },
    { id: "offer-out", label: w("Offer out", "عرض مرسل"), probability: 85,
      kind: "open", requiredAttachments: ["cv-pack", "signed-terms"],
      requiredFields: [] },
    { id: "placed", label: w("Placed", "تم التوظيف"), probability: 100,
      kind: "won", requiredAttachments: [], requiredFields: [] },
    { id: "withdrawn", label: w("Withdrawn", "تم السحب"), probability: 0,
      kind: "lost", requiredAttachments: [], requiredFields: [] },
  ],
  fields: [
    { key: "role-title", label: w("Role title", "المسمى الوظيفي"),
      type: "text", required: false, options: [], appliesTo: "both" },
    { key: "salary-offered", label: w("Salary offered", "الراتب المعروض"),
      type: "money", required: false, options: [],
      appliesTo: "opportunity" },
    { key: "seniority", label: w("Seniority", "الأقدمية"), type: "choice",
      required: false, appliesTo: "lead", options: [
        { value: "junior", label: w("Junior", "مبتدئ") },
        { value: "senior", label: w("Senior", "خبير") }] },
  ],
  offerTypes: [
    { id: "contingent", label: w("Contingent search", "بحث بالنتيجة"),
      unit: w("placement", "توظيف"), termMonths: null },
    { id: "retained", label: w("Retained search", "بحث بالاحتفاظ"),
      unit: w("search", "بحث"), termMonths: 6 },
  ],
  attachmentKinds: [
    { id: "job-spec", label: w("Job specification", "وصف الوظيفة") },
    { id: "cv-pack", label: w("CV pack", "ملفات السير الذاتية") },
    { id: "signed-terms", label: w("Signed terms", "الشروط الموقعة") },
  ],
  leadSources: [{ id: "referral", label: w("Referral", "إحالة") }],
  lostReasons: [{ id: "filled", label: w("Filled elsewhere", "شُغل") }],
  activityTypes: [
    { id: "call", label: w("Call", "مكالمة"), kind: "call" },
    { id: "task", label: w("Task", "مهمة"), kind: "task" },
  ],
  renewal: { enabled: true, termMonths: null, remindDaysBefore: 14,
    ownerRole: "sales_manager", attachKinds: ["signed-terms"],
    renewalStage: "shortlist" },
  nudge: { enabled: true, afterDays: 2, everyDays: 5, max: 2 },
  quote: { validityDays: 21, vatPercent: 5, sendRequires: ["signed-terms"],
    tiers: [{ minTotal: 10_000 * AED, role: "sales_manager" },
      { minTotal: 100_000 * AED, role: "gm" }] },
};

const TODAY = "2026-10-27";
const onFifth = () => {
  let s = host(HR);
  s = go(s, { type: "crm-template-add", template: RECRUITMENT, by: ME,
    on: TODAY });
  return go(s, { type: "crm-template-set", id: RECRUITMENT.id, by: ME,
    on: TODAY });
};

describe("a fifth template as pure data", () => {
  it("is valid and is not one of the four shipped", () => {
    expect(CrmTemplate.safeParse(RECRUITMENT).success).toBe(true);
    expect(CRM_TEMPLATES.map((t) => t.id)).not.toContain(RECRUITMENT.id);
  });

  it("is added and chosen with two actions", () => {
    const s0 = host(HR);
    const added = go(s0, { type: "crm-template-add", template: RECRUITMENT,
      by: ME, on: TODAY });
    expect(added.crm.customTemplates).toEqual([RECRUITMENT]);
    const s = go(added, { type: "crm-template-set", id: RECRUITMENT.id,
      by: ME, on: TODAY });
    expect(s.crm.settings.templateId).toBe("recruitment-agency");
    expect(resolveTemplate(s.crm)).toEqual(RECRUITMENT);
  });

  it("refuses a repeat, a bad template and a non-manager", () => {
    const s = onFifth();
    const again = go(s, { type: "crm-template-add", template: RECRUITMENT,
      by: ME, on: TODAY });
    expect(again).toBe(s);
    const bad = { ...RECRUITMENT, id: "no-won", stages:
      RECRUITMENT.stages.filter((x) => x.kind !== "won") };
    expect(go(host(HR), { type: "crm-template-add", template: bad,
      by: ME, on: TODAY }).crm.customTemplates).toHaveLength(0);
    const rep = host({ role: "employee", seatGrants: ["sales_rep"] as never,
      readOnly: false });
    expect(go(rep, { type: "crm-template-add", template: RECRUITMENT,
      by: ME, on: TODAY })).toBe(rep);
    expect(go(host(HR), { type: "crm-template-set", id: "nope", by: ME,
      on: TODAY }).crm.settings.templateId).toBe("bank-products");
  });

  it("runs a lead to an invoice draft with no code change", () => {
    const r = walk(onFifth());
    const { s } = r;
    const t = RECRUITMENT;
    // Vocabulary and stage ids come from the template alone.
    const tpl = resolveTemplate(s.crm);
    expect(tpl.vocabulary.lead.en).toBe("Vacancy lead");
    expect(tpl.vocabulary.customer.ar).toBe("جهة التوظيف");
    const stageIds = t.stages.map((x) => x.id);
    const o = world(s.crm).opps.find((x) => x.id === r.oppId)!;
    expect(stageIds).toContain(o.stage);
    expect(o.stage).toBe("placed");
    // A lead-only field (seniority) does not follow into the opportunity.
    expect(o.values).toEqual({ "role-title": "Sample",
      "salary-offered": 250_000 });
    expect(r.entered).toEqual(["shortlist", "interviews", "offer-out",
      "placed"]);
    // The gate refused where the template says, never elsewhere.
    expect(r.refused).toEqual(["shortlist", "interviews", "offer-out"]);
    expect(world(s.crm).leads.find((x) => x.id === r.leadId)!.values)
      .toEqual({ "role-title": "Sample", seniority: "junior" });
  });

  it("names exactly what each stage still needs", () => {
    let s = onFifth();
    s = go(s, { type: "crm-lead-save", by: ME, on: TODAY, lead: { id: "",
      name: "Gulf Tech", contactName: "", email: "", phone: "",
      source: "referral", offerType: "retained", values: {}, note: "" } });
    s = go(s, { type: "crm-lead-convert", id: "lead-0001", oppName: "CTO",
      value: 500_000, closeBy: "2026-12-30", by: ME, on: TODAY });
    expect(s.crm.opps[0]!.stage).toBe("intake");
    expect(moveCheck(s.crm, "opp-0001", "shortlist")).toEqual({ ok: false,
      missingAttachments: ["job-spec"], missingFields: ["role-title"],
      unknownStage: false });
    expect(moveCheck(s.crm, "opp-0001", "interviews")).toMatchObject({
      ok: false, missingAttachments: [], missingFields: ["salary-offered"] });
    expect(moveCheck(s.crm, "opp-0001", "nowhere")).toMatchObject({
      ok: false, unknownStage: true });
    const move = { type: "crm-opp-move", id: "opp-0001", stage: "shortlist",
      lostReason: "", by: ME, on: TODAY } as const;
    expect(go(s, move)).toBe(s);
    s = go(s, { type: "crm-attach", recordKind: "opportunity",
      recordId: "opp-0001", kind: "job-spec", name: "spec.pdf", by: ME,
      on: TODAY });
    expect(go(s, move)).toBe(s); // the field is still missing
    const o = s.crm.opps[0]!;
    s = go(s, { type: "crm-opp-save", by: ME, on: TODAY, opp: { id: o.id,
      name: o.name, companyId: o.companyId, contactId: o.contactId,
      offerType: o.offerType, value: o.value, closeBy: o.closeBy,
      values: { "role-title": "CTO" }, note: "", termMonths: null } });
    expect(go(s, move).crm.opps[0]!.stage).toBe("shortlist");
  });

  it("makes the renewal from its own rule", () => {
    const r = walk(onFifth());
    const due = expectedRenewal(r)!;
    // Retained search runs 6 months; the 14 days come from the rule.
    expect(due.dueOn).toBe(addMonths(r.wonOn, 6));
    expect(daysBetween(due.remindOn, due.dueOn)).toBe(14);
    const ren = r.s.crm.renewals.filter((x) => x.oppId === r.oppId);
    expect(ren).toHaveLength(1);
    expect(ren[0]).toMatchObject({ dueOn: due.dueOn,
      remindOn: due.remindOn, state: "open", owner: ME });
    // Starting it puts the renewal at the rule's own stage.
    const s = go(r.s, { type: "crm-renewal-start", id: ren[0]!.id, by: ME,
      on: r.last });
    const started = s.crm.opps.at(-1)!;
    expect(started.stage).toBe("shortlist");
    expect(started.renewsOppId).toBe(r.oppId);
    expect(s.crm.renewals.find((x) => x.id === ren[0]!.id)!
      .renewalOppId).toBe(started.id);
  });

  it("signs off per its tiers and nudges per its rule", () => {
    const r = walk(onFifth());
    const q = r.s.crm.quotes.find((x) => x.id === r.quoteId)!;
    expect(q.needs).toBe("sales_manager");
    expect(r.sentOn).toBe(q.sentOn);
    expect(r.nudgedOn).toEqual([addDays(r.sentOn, 2),
      addDays(r.sentOn, 7)]);
    // max is 2: no third nudge however late.
    const late = go(r.s, { type: "crm-nudge-send", quoteId: r.quoteId,
      by: ME, on: addDays(r.sentOn, 40) });
    expect(late.crm.quotes.find((x) => x.id === r.quoteId)!.nudges)
      .toHaveLength(2);
    expect(q.state).toBe("converted");
  });

  it("needs the General manager above the second tier", () => {
    let s = onFifth();
    s = go(s, { type: "crm-opp-save", by: ME, on: TODAY, opp: { id: "",
      name: "Big search", companyId: null, contactId: null,
      offerType: "retained", value: 1, closeBy: "2026-12-30", values: {},
      note: "", termMonths: null } });
    s = go(s, { type: "crm-quote-save", by: ME, on: TODAY, quote: { id: "",
      oppId: "opp-0001", validUntil: "", note: "", lines: [{
        offerType: "retained", description: "Fee", qtyMilli: 1000,
        unit: 100_000 * AED, discountBp: 0 }] } });
    s = go(s, { type: "crm-quote-submit", id: "quote-0001", by: ME,
      on: TODAY });
    expect(s.crm.quotes[0]!.needs).toBe("gm");
    const sign = (by: string) => ({ type: "crm-quote-decide",
      id: "quote-0001", verdict: "sign-off", reason: "", by,
      on: TODAY } as const);
    const byMgr = as(MGR, s);
    expect(go(byMgr, sign(SECOND))).toBe(byMgr);
    expect(go(as(GM, s), sign(GM_ID)).crm.quotes[0]!.state)
      .toBe("signed-off");
  });

  it("ends with a customer and a draft kept in CRM (no sales)", () => {
    const r = walk(onFifth());
    expect(r.s.crm.customers).toHaveLength(1);
    expect(r.s.crm.customers[0]!.name).toBe("Harbour Client");
    expect(r.s.crm.invoiceDrafts).toHaveLength(1);
    expect(r.s.crm.invoiceDrafts[0]!.quoteId).toBe(r.quoteId);
  });
});

/** The same walk for each shipped template: only data differs. */
describe.each(CRM_TEMPLATES.map((t) => [t.id, t] as const))(
  "the shipped template %s runs a sale end to end", (id, t) => {
    const start = () => go(host(HR), { type: "crm-template-set", id,
      by: ME, on: TODAY });

    it("walks lead, stages, won, quote, sign-off, nudge, convert", () => {
      const r = walk(start());
      const tpl = resolveTemplate(r.s.crm);
      expect(tpl.id).toBe(id);
      const stages = t.stages.map((x) => x.id);
      const open = t.stages.filter((x) => x.kind === "open");
      expect(r.entered).toEqual([...open.slice(1).map((x) => x.id),
        t.stages.find((x) => x.kind === "won")!.id]);
      for (const e of r.entered) expect(stages).toContain(e);
      // Gates refuse exactly where the template sets a requirement
      // not yet met (worked out here from the data alone).
      const lead = r.s.crm.leads.at(-1)!;
      const held = new Set<string>();
      const have = new Set(Object.keys(lead.values));
      const wantRefused: string[] = [];
      for (const e of r.entered) {
        const st = t.stages.find((x) => x.id === e)!;
        if (st.requiredAttachments.some((k) => !held.has(k)) ||
          st.requiredFields.some((k) => !have.has(k))) {
          wantRefused.push(e);
        }
        st.requiredAttachments.forEach((k) => held.add(k));
        st.requiredFields.forEach((k) => have.add(k));
      }
      expect(r.refused).toEqual(wantRefused);
      expect(r.s.crm.quotes.at(-1)!.state).toBe("converted");
      expect(r.s.crm.customers).toHaveLength(1);
      expect(r.s.crm.invoiceDrafts).toHaveLength(1);
    });

    it("makes the renewal its own rule says", () => {
      const r = walk(start());
      const ren = r.s.crm.renewals.filter((x) => x.oppId === r.oppId);
      const want = expectedRenewal(r);
      if (want === null) {
        expect(t.renewal.enabled).toBe(false);
        expect(ren).toHaveLength(0);
        return;
      }
      expect(ren).toHaveLength(1);
      expect(ren[0]).toMatchObject(want);
      expect(daysBetween(want.remindOn, want.dueOn))
        .toBe(t.renewal.remindDaysBefore);
    });
  });

describe("the insurance renewal reminder", () => {
  const ins = CRM_TEMPLATES.find((t) => t.id === "insurance-renewal")!;
  it("is 30 days before the end and carries its attachment kinds", () => {
    expect(ins.renewal).toMatchObject({ enabled: true,
      remindDaysBefore: 30, renewalStage: "renewal",
      attachKinds: ["policy-schedule", "previous-quote"] });
    const kinds = ins.attachmentKinds.map((k) => k.id);
    for (const k of ins.renewal.attachKinds) expect(kinds).toContain(k);
    let s = go(host(HR), { type: "crm-template-set", id: ins.id, by: ME,
      on: TODAY });
    const r = walk(s);
    s = r.s;
    const ren = s.crm.renewals.find((x) => x.oppId === r.oppId)!;
    expect(daysBetween(ren.remindOn, ren.dueOn)).toBe(30);
    expect(ren.dueOn).toBe(addMonths(r.wonOn, 12));
    // The reminder shows which of its attachments the file holds.
    const crm = { tpl: ins, w: world(s.crm), today: ren.remindOn } as
      unknown as Crm;
    const row = renewalRows(crm).find((x) => x.r.id === ren.id)!;
    expect(row.status).toBe("reminder");
    expect(row.held).toEqual(["policy-schedule"]);
    expect(row.missing).toEqual(["previous-quote"]);
    const started = go(s, { type: "crm-renewal-start", id: ren.id,
      by: ME, on: ren.remindOn });
    expect(started.crm.opps.at(-1)!.stage).toBe("renewal");
  });
});
