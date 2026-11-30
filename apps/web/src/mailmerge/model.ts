import { stepsFor } from "../asks/model";
import type { AsksSlice } from "../demo/asks-state";
import type {
  RequestTemplate,
  RequestTypeId,
  WhoSignsRow,
} from "../demo/data/signing-types";
import type { DemoData } from "../demo/data/types";
import type { Role } from "../demo/state";
import type { Lang } from "../i18n/types";
import { fromLegacy } from "./engine";
import { SAMPLES, type Category, type Sample } from "./library";
import type { MergeTemplate } from "./state";

/** Mail merge is for HR and the General manager (it reads pay). */
export const mayMerge = (role: Role): boolean =>
  role === "hr" || role === "gm";

/** The old `{placeholder}` names, as merge fields. */
export const LEGACY_FIELDS: Readonly<Record<string, string>> = {
  "employee name": "name", "employee number": "employee_number",
  "job title": "job_title", grade: "grade", "joining date": "start_date",
  nationality: "nationality", salary: "monthly_salary",
  company: "company", "issue date": "today",
};

/** Who-signs rows a merged letter may follow: letters and hiring. */
export const signingRows = (d: DemoData): readonly WhoSignsRow[] =>
  d.signing.table.filter((r) => r.group === "letters" ||
    r.group === "hiring");

/** The signing chain of a letter type, as role words in order. */
export function chainWords(d: DemoData, s: Pick<AsksSlice,
  "signingEdits">, type: RequestTypeId, then: string): string {
  return stepsFor(d, s, type).map((r) => d.signing.roleText[r.role])
    .join(then);
}

export const ruleLabel = (d: DemoData, type: RequestTypeId): string =>
  d.signing.table.find((r) => r.type === type)?.label ?? type;

export function blankTemplate(lang: Lang): MergeTemplate {
  return { id: "", name: "", category: "general", lang,
    body: "", addressee: lang === "ar" ? "إلى من يهمه الأمر"
      : "To whom it may concern", signing: "employment-proof",
    letterhead: "head-office", from: null };
}

export function fromSample(x: Sample, lang: Lang): MergeTemplate {
  return { id: "", name: x.name[lang], category: x.category, lang,
    body: x.body[lang], addressee: x.addressee[lang],
    signing: x.signing, letterhead: "head-office", from: x.id };
}

/** An old request template as a merge template. */
export function fromRequest(t: RequestTemplate, lang: Lang)
  : MergeTemplate {
  return { id: "", name: t.name, category: "general", lang,
    body: fromLegacy(t.body, LEGACY_FIELDS),
    addressee: lang === "ar" ? "إلى من يهمه الأمر"
      : "To whom it may concern", signing: t.signing,
    letterhead: t.letterhead, from: `req:${t.id}` };
}

/** Does the text match every word typed (name, category, summary)? */
export function matches(hay: string, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const h = hay.toLowerCase();
  return words.every((w) => h.includes(w));
}

export const samplesIn = (cat: Category | "all", query: string, lang: Lang)
  : Sample[] => SAMPLES.filter((x) => (cat === "all" ||
    x.category === cat) && matches(`${x.name[lang]} ${x.summary[lang]}`,
  query));
