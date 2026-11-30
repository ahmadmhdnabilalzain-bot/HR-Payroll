import type { DemoData } from "../demo/data/types";
import { formatDate } from "../i18n/format";
import { createT } from "../i18n/t";
import type { Lang } from "../i18n/types";
import type { DayFact } from "./facts";
import type { RuleKind, Rung, Template, WarnSettings } from "./state";

/**
 * The warning letter: a template with `{tokens}` filled from the case.
 * The client may edit its own template (Setup, warnings); until it does
 * the catalogue's prepared wording stands. The letter says what is
 * attributed to the person, which step it is, and the step after it
 * (Executive Regulation: "the penalty he shall bear in the event of
 * recidivism"). The company name comes from the data, never from here.
 * The PDF draws Latin text only, so only the English text is printed.
 */
export const TOKENS = ["date", "name", "number", "role", "company",
  "reference", "rung", "rule", "facts", "next"] as const;

export type Token = (typeof TOKENS)[number];

const LANGS: readonly Lang[] = ["en", "ar"];

const RUNG_KEY = { caution: "warnings.rungCaution",
  warning: "warnings.rungWarning" } as const;
const RULE_KEY = { late: "warnings.ruleLate", absence: "warnings.ruleAbsence",
  short: "warnings.ruleShort" } as const;
const TPL_KEY = { caution: "warnings.tplCaution",
  warning: "warnings.tplWarning" } as const;

export const rungWord = (rung: Rung, lang: Lang): string =>
  createT(lang)(RUNG_KEY[rung]);
export const ruleWord = (rule: RuleKind, lang: Lang): string =>
  createT(lang)(RULE_KEY[rule]);

/** The prepared wording of a rung in one language. */
export const defaultTemplate = (rung: Rung): Template => ({
  en: createT("en")(TPL_KEY[rung]), ar: createT("ar")(TPL_KEY[rung]) });

/** The template in force for a rung: the client's own, or the default. */
export const templateOf = (set: Pick<WarnSettings, "templates">,
  rung: Rung): Template => set.templates[rung] ?? defaultTemplate(rung);

/** Fill `{token}` placeholders; an unknown one stays visible. */
export const fillTemplate = (text: string,
  vars: Partial<Record<Token, string>>): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => vars[k as Token] ?? all);

/** "5 Oct 2026, 13 Oct 2026". */
const datesText = (facts: readonly DayFact[], lang: Lang): string =>
  facts.map((f) => formatDate(f.date, lang)).join(", ");

export interface LetterInput {
  employeeId: string;
  ruleId: RuleKind;
  rung: Rung;
  nextRung: Rung | null;
  ladderEnded: boolean;
  facts: readonly DayFact[];
  windowDays: number;
  reference: string;
  on: string;
}

/** The sentence that says what is attributed, in one language. */
function factsLine(i: LetterInput, lang: Lang): string {
  const t = createT(lang);
  const key = i.ruleId === "late" ? "warnings.factsLate"
    : i.ruleId === "absence" ? "warnings.factsAbsence"
      : "warnings.factsShort";
  return t(key, { count: i.facts.length, days: i.windowDays,
    dates: datesText(i.facts, lang) });
}

/** The line on repetition, in one language. */
function nextLine(i: LetterInput, lang: Lang): string {
  const t = createT(lang);
  return i.nextRung === null || i.ladderEnded
    ? t("warnings.nextEnd")
    : t("warnings.nextRung", { rung: rungWord(i.nextRung, lang) });
}

/** One language of the letter, from a template text. */
export function composeIn(d: DemoData, i: LetterInput, text: string,
  lang: Lang): string {
  const p = d.people.person(i.employeeId);
  return fillTemplate(text, { date: formatDate(i.on, lang),
    name: p?.name[lang] ?? i.employeeId, number: p?.number ?? "",
    role: p?.role[lang] ?? "", company: d.companyName[lang],
    reference: i.reference, rung: rungWord(i.rung, lang),
    rule: ruleWord(i.ruleId, lang), facts: factsLine(i, lang),
    next: nextLine(i, lang) });
}

/** Both languages, from the template in force. */
export function composeLetter(d: DemoData, i: LetterInput,
  set: Pick<WarnSettings, "templates">): Template {
  const tpl = templateOf(set, i.rung);
  const [en, ar] = LANGS.map((l) => composeIn(d, i, tpl[l], l));
  return { en: en ?? "", ar: ar ?? "" };
}

/**
 * The letter as held, in one language. A letter booked in the session
 * is filled already; the demo's seeded history keeps the person's and
 * the company's tokens (`{name}`, `{role}`, `{number}`, `{company}`) so
 * the tenant's own words fill them, never a name written in the code.
 */
export function heldLetter(d: DemoData, k: { employeeId: string;
  letter: Template }, lang: Lang): string {
  const p = d.people.person(k.employeeId);
  return fillTemplate(k.letter[lang], { name: p?.name[lang] ??
    k.employeeId, role: p?.role[lang] ?? "", number: p?.number ?? "",
  company: d.companyName[lang] });
}

/** The letter's lines for a document: blank lines are dropped. */
export const letterLines = (text: string): string[] =>
  text.split("\n").map((x) => x.trimEnd()).filter((x) => x.trim() !== "");
