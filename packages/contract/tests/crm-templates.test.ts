import { describe, expect, it } from "vitest";
import { CrmTemplate } from "../src/crm";
import { CRM_TEMPLATES, CRM_TEMPLATE_IDS, crmTemplateById }
  from "../src/crm-templates";

const ARABIC = /[؀-ۿ]/;
const BANNED = /approved|kyc|regulat|complian|certif/i;

type Words = { en: string; ar: string };
function labels(v: unknown, out: Words[] = []): Words[] {
  if (Array.isArray(v)) v.forEach((x) => labels(x, out));
  else if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (typeof o.en === "string" && typeof o.ar === "string") {
      out.push(o as Words);
    } else Object.values(o).forEach((x) => labels(x, out));
  }
  return out;
}
const copy = (t: CrmTemplate): CrmTemplate => structuredClone(t);

describe("shipped CRM templates", () => {
  it("are the four named ones, with unique ids", () => {
    expect(CRM_TEMPLATE_IDS).toEqual(["generic", "trading",
      "bank-products", "insurance-renewal"]);
    expect(new Set(CRM_TEMPLATE_IDS).size).toBe(4);
    expect(crmTemplateById("trading")?.id).toBe("trading");
    expect(crmTemplateById("nope")).toBeUndefined();
  });
  for (const t of CRM_TEMPLATES) {
    describe(t.id, () => {
      it("passes CrmTemplate.parse", () => {
        expect(CrmTemplate.safeParse(t).success).toBe(true);
      });
      it("has English and Arabic on every label", () => {
        const all = labels(t);
        expect(all.length).toBeGreaterThan(20);
        for (const l of all) {
          expect(l.en.trim().length).toBeGreaterThan(0);
          expect(l.ar).toMatch(ARABIC);
        }
      });
      it("avoids words that imply a regulatory claim", () => {
        for (const l of labels(t)) {
          expect(l.en).not.toMatch(BANNED);
          expect(l.ar).not.toMatch(BANNED);
        }
      });
      it("rises in probability along the open stages", () => {
        const open = t.stages.filter((s) => s.kind === "open")
          .map((s) => s.probability);
        open.forEach((p, i) => {
          if (i > 0) expect(p).toBeGreaterThanOrEqual(open[i - 1]!);
        });
      });
    });
  }
  it("insurance-renewal carries the renewal rule it promises", () => {
    const t = crmTemplateById("insurance-renewal")!;
    expect(t.renewal).toMatchObject({ enabled: true, termMonths: 12,
      remindDaysBefore: 30, ownerRole: "account_owner",
      renewalStage: "renewal" });
    expect(t.renewal.attachKinds).toEqual(["policy-schedule",
      "previous-quote"]);
    expect(t.nudge).toEqual({ enabled: true, afterDays: 3, everyDays: 4,
      max: 4 });
    expect(t.quote.tiers.some((x) => x.role === "gm")).toBe(true);
  });
  it("generic has the 5,000,000 fils manager tier", () => {
    const t = crmTemplateById("generic")!;
    expect(t.quote.tiers[0]).toEqual({ minTotal: 5_000_000,
      role: "sales_manager" });
  });
});

describe("a broken template is refused", () => {
  const base = crmTemplateById("bank-products")!;
  const breaks: [string, (t: CrmTemplate) => void][] = [
    ["unknown stage attachment kind", (t) => {
      t.stages[3]!.requiredAttachments = ["ghost"];
    }],
    ["unknown stage field", (t) => {
      t.stages[2]!.requiredFields = ["ghost"];
    }],
    ["duplicate stage id", (t) => { t.stages[1]!.id = t.stages[0]!.id; }],
    ["no won stage", (t) => {
      t.stages = t.stages.filter((s) => s.kind !== "won");
    }],
    ["won stage not 100", (t) => {
      t.stages.find((s) => s.kind === "won")!.probability = 90;
    }],
    ["renewal stage not a stage", (t) => {
      t.renewal.renewalStage = "ghost";
    }],
    ["non-rising tiers", (t) => {
      t.quote.tiers = [{ minTotal: 900, role: "sales_manager" },
        { minTotal: 900, role: "gm" }];
    }],
  ];
  for (const [name, mutate] of breaks) {
    it(name, () => {
      const t = copy(base);
      mutate(t);
      expect(CrmTemplate.safeParse(t).success).toBe(false);
    });
  }
});

describe("a fifth template is data only (rule 5)", () => {
  const w = (en: string, ar: string) => ({ en, ar });
  const recruitment: CrmTemplate = {
    id: "recruitment-agency", version: 1,
    name: w("Recruitment agency", "وكالة توظيف"),
    description: w("Placing candidates with employers.",
      "ترشيح المرشحين لدى أصحاب العمل."),
    vocabulary: {
      lead: w("Vacancy lead", "فرصة شاغر"),
      leads: w("Vacancy leads", "فرص الشواغر"),
      opportunity: w("Search", "بحث"), opportunities: w("Searches", "بحوث"),
      offer: w("Placement", "ترشيح"), quote: w("Fee quote", "عرض الأتعاب"),
      quotes: w("Fee quotes", "عروض الأتعاب"),
      renewal: w("Rehire", "إعادة توظيف"),
      renewals: w("Rehires", "إعادات التوظيف"),
      customer: w("Employer", "صاحب عمل"),
    },
    stages: [
      { id: "brief", label: w("Brief", "إحاطة"), probability: 15,
        kind: "open", requiredAttachments: [], requiredFields: [] },
      { id: "shortlist", label: w("Shortlist", "قائمة مختصرة"),
        probability: 50, kind: "open", requiredAttachments: ["job-spec"],
        requiredFields: ["seniority"] },
      { id: "interview", label: w("Interview", "مقابلة"),
        probability: 75, kind: "open", requiredAttachments: [],
        requiredFields: [] },
      { id: "placed", label: w("Placed", "تم الترشيح"), probability: 100,
        kind: "won", requiredAttachments: ["signed-terms"],
        requiredFields: [] },
      { id: "withdrawn", label: w("Withdrawn", "مسحوب"), probability: 0,
        kind: "lost", requiredAttachments: [], requiredFields: [] },
    ],
    fields: [{ key: "seniority", label: w("Seniority", "المستوى"),
      type: "choice", required: true, appliesTo: "opportunity",
      options: [{ value: "junior", label: w("Junior", "مبتدئ") },
        { value: "senior", label: w("Senior", "خبير") }] }],
    offerTypes: [{ id: "permanent", label: w("Permanent", "دائم"),
      unit: w("placement", "ترشيح"), termMonths: null }],
    attachmentKinds: [
      { id: "job-spec", label: w("Job specification", "وصف الوظيفة") },
      { id: "signed-terms", label: w("Signed terms", "الشروط الموقعة") },
    ],
    leadSources: [{ id: "referral", label: w("Referral", "إحالة") }],
    lostReasons: [{ id: "filled", label: w("Filled elsewhere",
      "تم شغلها في مكان آخر") }],
    activityTypes: [{ id: "call", label: w("Call", "مكالمة"),
      kind: "call" }],
    renewal: { enabled: false, termMonths: null, remindDaysBefore: 30,
      ownerRole: "account_owner", attachKinds: [], renewalStage: "" },
    nudge: { enabled: true, afterDays: 14, everyDays: 14, max: 2 },
    quote: { validityDays: 14, vatPercent: 5, sendRequires: [],
      tiers: [{ minTotal: 2_000_000, role: "sales_manager" }] },
  };
  it("passes CrmTemplate.parse with no code change", () => {
    const out = CrmTemplate.parse(recruitment);
    expect(out.nudge.afterDays).toBe(14);
    expect(CRM_TEMPLATE_IDS).not.toContain(out.id);
  });
});
