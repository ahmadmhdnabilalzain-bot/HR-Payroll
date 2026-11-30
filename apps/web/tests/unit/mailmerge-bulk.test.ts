import { describe, expect, it } from "vitest";
import { chainFor } from "../../src/asks/model";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { frozenText, inert, planBatch, planOne } from
  "../../src/mailmerge/bulk";
import { fieldsFor, knownKeys, valuesFor } from "../../src/mailmerge/fields";
import { CATEGORIES, SAMPLES } from "../../src/mailmerge/library";
import { fromRequest, fromSample, mayMerge, samplesIn } from
  "../../src/mailmerge/model";
import { runBatch } from "../../src/mailmerge/run";
import { templateId, type MergeTemplate } from
  "../../src/mailmerge/state";
import { render } from "../../src/mailmerge/engine";
import { templatesOf } from "../../src/asks/model";

const d = buildDemoData();
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const people = d.people.people().filter((x) => x.status !== "left");
const ids = people.slice(0, 5).map((x) => x.id);

const tpl = (body: string, over: Partial<MergeTemplate> = {})
  : MergeTemplate => ({ id: "mm-tpl-1", name: "Test letter",
  category: "general", lang: "en", body, addressee: "To {{name}}",
  signing: "employment-proof", letterhead: "head-office", from: null,
  ...over });

/** Dispatch the way the app does: a list of actions, in order. */
function apply(s: DemoState, as_: Action[]): DemoState {
  return as_.reduce((x, a) => reduce(x, a), s);
}

describe("merge fields from the people data", () => {
  it("fills every non-pay field for a person, in English and Arabic", () => {
    for (const lang of ["en", "ar"] as const) {
      const v = valuesFor(d, "hr", ids[0]!, lang)!;
      for (const k of ["name", "job_title", "department", "start_date",
        "company", "today", "grade", "branch"]) {
        expect([k, typeof v[k]]).toEqual([k, "string"]);
      }
    }
    const ar = valuesFor(d, "hr", ids[0]!, "ar")!;
    expect(/[؀-ۿ]/.test(ar["name"] ?? "")).toBe(true);
  });

  it("pay fields exist only for HR and the General manager", () => {
    const pay = (r: Role): boolean => fieldsFor(r)
      .some((x) => x.key === "monthly_salary");
    expect(pay("hr")).toBe(true);
    expect(pay("gm")).toBe(true);
    for (const r of ["it", "manager", "employee"] as const) {
      expect(pay(r)).toBe(false);
      expect(knownKeys(r)).not.toContain("monthly_salary");
      expect(mayMerge(r)).toBe(false);
    }
    expect(valuesFor(d, "it", ids[0]!, "en")!["monthly_salary"]).toBeNull();
  });
});

describe("bulk generation plan", () => {
  const s = as(INITIAL, "hr");

  it("makes a request per person with the chain of the letter type", () => {
    const plan = planBatch(d, s, tpl("Dear {{first_name}}, {{job_title}}."),
      ids);
    expect(plan.every((r) => r.reason === null && r.draft !== null))
      .toBe(true);
    const x = plan[0]!.draft!;
    expect(x.chain).toEqual(chainFor(d, s, "employment-proof", ids[0]!)
      .steps);
    expect(x.by).toBe(personFor(d, "hr"));
    expect(x.body).not.toMatch(/\{\{/);
  });

  it("gives a reason, naming the field, for a person who lacks one", () => {
    // The probation date is empty for people past probation.
    const plan = planBatch(d, s, tpl("Ends {{probation_end}}."),
      people.map((x) => x.id));
    const bad = plan.filter((r) => r.reason !== null);
    expect(bad.length).toBeGreaterThan(0);
    expect(bad[0]!.reason).toEqual({ code: "missing",
      keys: ["probation_end"] });
    expect(bad[0]!.draft).toBeNull();
    expect(plan.some((r) => r.reason === null)).toBe(true);
  });

  it("an unknown field fails every person, with its name", () => {
    const plan = planBatch(d, s, tpl("{{shoe_size}}"), ids);
    expect(plan.every((r) => r.reason?.code === "unknown" &&
      r.reason.keys.includes("shoe_size"))).toBe(true);
  });

  it("a person who has left, or does not exist, fails", () => {
    const left = d.people.people().find((x) => x.status === "left");
    const r = planOne(d, s, tpl("{{name}}"), "emp-nobody");
    expect(r.reason?.code).toBe("gone");
    if (left !== undefined) {
      expect(planOne(d, s, tpl("{{name}}"), left.id).reason?.code)
        .toBe("gone");
    }
  });

  it("pay is a placeholder in the frozen letter, never the figure", () => {
    const plan = planOne(d, s, tpl("Pay: {{monthly_salary}}."), ids[0]!);
    expect(plan.draft!.showsPay).toBe(true);
    expect(plan.draft!.body).toBe("Pay: {salary}.");
    expect(plan.draft!.body).not.toMatch(/AED/);
  });

  it("IT, a manager or an employee cannot merge pay", () => {
    for (const r of ["it", "manager", "employee"] as const) {
      const out = planOne(d, as(INITIAL, r), tpl("{{monthly_salary}}"),
        ids[0]!);
      expect(out.reason).toEqual({ code: "unknown",
        keys: ["monthly_salary"] });
    }
  });

  it("a value that looks like a placeholder is made inert", () => {
    const r = render("{{name}}", { name: "{salary} {job title}" });
    expect(frozenText(r.parts)).not.toMatch(/[{}]/);
    expect(inert("{x}")).toBe("｛x｝");
  });
});

describe("running a batch: the store and the audit trail", () => {
  it("makes N separate requests, one batch record, N+1 audit lines",
    () => {
      const s0 = as(INITIAL, "hr");
      const t = tpl("Dear {{first_name}}, welcome as {{job_title}}.");
      const plan = planBatch(d, s0, t, ids);
      const sent: Action[] = [];
      let s = s0;
      const lines: string[] = [];
      const dispatch = (a: Action): void => {
        sent.push(a);
        const e = auditFor(a, s, d);
        if (e !== null) lines.push(e.action);
        s = reduce(s, a);
      };
      const r = runBatch(dispatch, plan, s0.nextAsk, t, personFor(d, "hr"),
        d.signing.asOf);
      expect(r).toEqual({ made: ids.length, failed: 0 });
      expect(s.catAsks).toHaveLength(ids.length);
      expect(new Set(s.catAsks.map((x) => x.id)).size).toBe(ids.length);
      expect(s.mmBatches).toHaveLength(1);
      const b = s.mmBatches[0]!;
      expect(b.rows.map((x) => x.askId).sort())
        .toEqual(s.catAsks.map((x) => x.id).sort());
      expect(lines.filter((x) => x === "people.request-sent"))
        .toHaveLength(ids.length);
      expect(lines.filter((x) => x === "people.merge-batch"))
        .toHaveLength(1);
      // Each letter is for its own person and carries its own text.
      const names = s.catAsks.map((x) => x.body);
      expect(new Set(names).size).toBe(ids.length);
    });

  it("records failures in the batch and makes no letter for them", () => {
    const s0 = as(INITIAL, "hr");
    const t = tpl("Ends {{probation_end}}.");
    const plan = planBatch(d, s0, t, people.map((x) => x.id));
    const s = apply(s0, []);
    let st = s;
    runBatch((a) => { st = reduce(st, a); }, plan, s0.nextAsk, t, "x",
      d.signing.asOf);
    const b = st.mmBatches[0]!;
    const failed = b.rows.filter((x) => x.askId === null);
    expect(failed.length).toBeGreaterThan(0);
    expect(failed.every((x) => x.reason?.code === "missing")).toBe(true);
    expect(st.catAsks).toHaveLength(b.rows.length - failed.length);
  });

  it("the audit line of a batch holds counts and the template only", () => {
    const s0 = as(INITIAL, "hr");
    const a: Action = { type: "mm-batch", batch: { templateId: "t",
      templateName: "Offer", lang: "en", by: "x", on: d.signing.asOf,
      rows: [{ employeeId: "e1", name: "Secret Name", askId: "ask-1",
        reason: null }, { employeeId: "e2", name: "Other", askId: null,
        reason: { code: "missing", keys: ["manager"] } }] } };
    const e = auditFor(a, s0, d)!;
    expect(e.summary).toContain("1 letter from Offer");
    expect(e.summary).toContain("1 could not be made");
    expect(e.summary).not.toContain("Secret Name");
  });
});

describe("templates, library and cloning", () => {
  it("saving a new template gives it an id and audits it", () => {
    const s0 = as(INITIAL, "hr");
    const t = fromSample(SAMPLES[0]!, "en");
    const a: Action = { type: "mm-template-save", template: t,
      what: "cloned" };
    expect(auditFor(a, s0, d)!.summary).toContain("cloned from the library");
    const s1 = reduce(s0, a);
    expect(s1.mmTemplates[0]!.id).toBe(templateId(s0.mmSeq));
    const edit: Action = { type: "mm-template-save", what: "edited",
      template: { ...s1.mmTemplates[0]!, name: "Renamed" } };
    const s2 = reduce(s1, edit);
    expect(s2.mmTemplates).toHaveLength(1);
    expect(s2.mmTemplates[0]!.name).toBe("Renamed");
  });

  it("every sample uses only fields that exist, in both languages", () => {
    const known = new Set(knownKeys("hr"));
    for (const x of SAMPLES) {
      for (const lang of ["en", "ar"] as const) {
        const r = render(`${x.addressee[lang]}\n${x.body[lang]}`, {},
          { known });
        expect([x.id, r.unknown]).toEqual([x.id, []]);
      }
      expect(d.signing.table.some((r) => r.type === x.signing)).toBe(true);
    }
  });

  it("every sample's chain gives HR then the GM, or HR alone, per rule",
    () => {
      for (const x of SAMPLES) {
        const steps = chainFor(d, as(INITIAL, "hr"), x.signing,
          ids[0]!).steps;
        expect(steps.length).toBeGreaterThan(0);
      }
      expect(chainFor(d, as(INITIAL, "hr"), "salary-certificate",
        ids[0]!).steps.map((c) => c.role)).toEqual(["hr", "gm"]);
    });

  it("has a sample in every category but none beyond the list", () => {
    for (const c of CATEGORIES) {
      expect([c, SAMPLES.some((x) => x.category === c)])
        .toEqual([c, true]);
    }
    expect(samplesIn("certificate", "", "en").length).toBeGreaterThan(1);
    expect(samplesIn("all", "warning", "en")).toHaveLength(1);
    expect(samplesIn("all", "nonsense zzz", "en")).toHaveLength(0);
  });

  it("no sample promises legal or compliance cover", () => {
    const all = JSON.stringify(SAMPLES).toLowerCase();
    expect(all).not.toMatch(/compliant|certified|legally binding|guarantee/);
  });

  it("an old request template converts to merge fields", () => {
    const old = templatesOf(d, INITIAL).find((x) => x.group === "letters")!;
    const m = fromRequest(old, "en");
    expect(m.body).not.toMatch(/\{(employee name|job title|joining date)\}/);
    expect(m.signing).toBe(old.signing);
    expect(m.from).toBe(`req:${old.id}`);
  });
});
