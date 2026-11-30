import { forbidden, foldArabic, type Flat } from "@payroll/glossary";
import { DEMO_LABELS } from "@payroll/demo-data";
import { describe, expect, it } from "vitest";
import { auditInput } from "../../scripts/arabic-audit-input";
import { ar } from "../../src/i18n/ar";
import { en } from "../../src/i18n/en";
import { flatten } from "../../src/i18n/t";
import { GROUPS } from "../../src/nav/groups";
import { SHORT } from "../../src/nav/short";
import { ALL_AREAS } from "../../src/nav/areas";
import {
  REPLY_TEXTS,
  TEMPLATE_TERMS,
  TEMPLATES,
} from "../../../../packages/contract/src/index";

/**
 * The Arabic wording rules (sign off, book, decline: LEDGER 24u) are
 * also kept outside the catalogue: navigation labels, the demo labels
 * and the contract copy that e-mail and WhatsApp send (LEDGER 24bs).
 * Each surface is flattened to key and text and put through the same
 * `forbidden` scan the catalogue uses. A homograph is allowed one key
 * at a time, with the reason, never by loosening the list.
 */

const NONE = new Set<string>();

/** Navigation: area labels, group names and short names. */
function navFlat(): Flat {
  const out: Record<string, string> = {};
  for (const a of ALL_AREAS) out[`nav.area.${a.id}`] = a.label.ar;
  for (const g of GROUPS) out[`nav.group.${g.section}.${g.id}`] =
    g.label.ar;
  for (const [id, v] of Object.entries(SHORT)) out[`nav.short.${id}`] =
    v.ar;
  return out;
}

function contractFlat(): Flat {
  const out: Record<string, string> = {};
  for (const [k, t] of Object.entries(TEMPLATES)) {
    out[`template.${k}.subject`] = t.ar.subject;
    out[`template.${k}.body`] = t.ar.body;
  }
  for (const [k, t] of Object.entries(TEMPLATE_TERMS)) {
    out[`term.${k}`] = t.ar;
  }
  for (const [k, t] of Object.entries(REPLY_TEXTS)) out[`reply.${k}`] = t.ar;
  return out;
}

const demoFlat = (): Flat => ({ ...DEMO_LABELS.ar });

/** Homographs: a key may use the word in its other sense. */
const ALLOWED: Readonly<Record<string, string>> = {
  "ar-approved nav.area.intel.bus-factor":
    "الاعتماد الفردي is dependence on one person, not approval.",
  "ar-compliant dept.compliance":
    "The name of a department in the demo company, not a claim.",
  "ar-compliant job.compliance-officer":
    "A job title in the demo company, not a claim.",
};

/** Every group except the WPS one, which depends on the tenant. */
function open(flat: Flat): string[] {
  return forbidden(flat, "ar", NONE)
    .filter((f) => f.kind !== "ar-wps")
    .map((f) => `${f.kind} ${f.key}`)
    .filter((id) => ALLOWED[id] === undefined);
}

describe("Arabic wording outside the catalogue", () => {
  it("scans real surfaces", () => {
    expect(Object.keys(navFlat()).length).toBeGreaterThan(200);
    expect(Object.keys(contractFlat()).length).toBeGreaterThan(20);
    expect(Object.keys(demoFlat()).length).toBeGreaterThan(20);
  });
  it("navigation labels have no approval wording", () => {
    expect(open(navFlat())).toEqual([]);
  });
  it("demo labels have no approval wording", () => {
    expect(open(demoFlat())).toEqual([]);
  });
  it("contract copy (e-mail and WhatsApp) has no approval wording", () => {
    expect(open(contractFlat())).toEqual([]);
  });
  it("the scan catches the old wording on each surface", () => {
    expect(open({ "nav.x": "سرعة الموافقات" })).toEqual(
      ["ar-approved nav.x"]);
    expect(open({ "label.x": "معتمد" })).toEqual(["ar-approved label.x"]);
    expect(open({ "reply.x": "تمت الموافقة. شكرًا لك." })).toEqual(
      ["ar-approved reply.x"]);
  });
  it("every allowance is still in use", () => {
    const all = [navFlat(), demoFlat(), contractFlat()].flatMap((f) =>
      forbidden(f, "ar", NONE)).map((x) => `${x.kind} ${x.key}`);
    for (const id of Object.keys(ALLOWED)) expect(all).toContain(id);
  });
});

/**
 * Caveats ("not confirmed ...") are guards against implying a regulator
 * or a bank accepts a file. An Arabic message must carry the same
 * caveat as its English twin (LEDGER 24bs, review F4).
 */
const CAVEAT_EN = /not (?:yet )?confirmed|unconfirmed|not been confirmed/i;
// Folded Arabic: "لم يتم تأكيد", "لم يتأكد", "غير مؤكد", "غير مؤكدة".
const CAVEAT_AR = new RegExp("(?:لم|لا)\\s+(?:يتم\\s+)?(?:ت?اكيد|يتاكد|" +
  "تتاكد|التاكد|التحقق)|غير\\s+(?:ال)?(?:مؤكد|مثبت)", "u");

describe("caveat parity", () => {
  const E = flatten(en) as Record<string, string | Record<string, string>>;
  const A = flatten(ar) as Record<string, string | Record<string, string>>;
  const texts = (v: string | Record<string, string> | undefined)
    : string[] => v === undefined ? []
    : typeof v === "string" ? [v] : Object.values(v);
  const keys = Object.keys(E).filter((k) =>
    texts(E[k]).some((s) => CAVEAT_EN.test(s)));

  it("finds the caveat keys (the three file-ready ones among them)", () => {
    for (const k of ["payrun.ready", "payrun.readyWps",
      "reports.fileReady"]) expect(keys).toContain(k);
  });

  it("every English caveat has an Arabic caveat and the same holes", () => {
    for (const k of keys) {
      const a = texts(A[k]);
      expect(a.length, k).toBeGreaterThan(0);
      expect(a.every((s) => CAVEAT_AR.test(foldArabic(s))), k).toBe(true);
      const holes = (xs: string[]) => [...new Set(xs.flatMap((s) =>
        [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1])))].sort();
      expect(holes(a), k).toEqual(holes(texts(E[k])));
    }
  });

  it("the ready messages keep the MOHRE and bank-test wording", () => {
    const f = (k: string): string => foldArabic(String(A[k]));
    expect(f("payrun.readyWps")).toContain(foldArabic(
      "وزارة الموارد البشرية والتوطين"));
    expect(f("payrun.readyWps")).toContain("باختبار");
    expect(f("reports.fileReady")).toContain(foldArabic(
      "وزارة الموارد البشرية والتوطين"));
    expect(f("payrun.ready")).toContain("باختبار");
  });

  it("the check catches a dropped caveat", () => {
    expect(CAVEAT_AR.test(foldArabic("جاهز للرفع إلى {bank}."))).toBe(false);
    expect(CAVEAT_AR.test(foldArabic("جاهز. لم يتم تأكيده باختبار")))
      .toBe(true);
  });

  it("the audit input still covers the catalogue surface", () => {
    expect(Object.keys(auditInput().ar).length).toBeGreaterThan(1000);
  });
});
