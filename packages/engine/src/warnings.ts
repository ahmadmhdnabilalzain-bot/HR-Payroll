import { daysBetween } from "./dates";

/**
 * Warnings from attendance, pure rules (LEDGER 24ce, 24bl). Sources:
 * docs/research/2026-11-29-uae-warnings-discipline.md. Nothing here
 * says a step is lawful or compliant: a rule only SUGGESTS, HR decides.
 *
 * Numbers. The law's own words are kept as constants only where the
 * research quotes a single, undisputed text:
 *  - Art 39(1)(d), suspension "not exceeding fourteen (14) days"
 *    (research section 2.1; labour-law-primary.md line 129).
 * A number the repo cannot confirm is never defaulted:
 *  - Art 39(1)(c), the deduction: "not exceeding the wages of five (5)
 *    days per month" in the portal text, "not less than" in two other
 *    official English texts, and 5% of the wage in the deduction
 *    article (research 2.1, 2.4). Open owner question, so the cap is
 *    "asked for": HR enters it, and until then the check says Not
 *    computed with the reason.
 */
export const WARN_RULE_KINDS = ["late", "absence", "short"] as const;
export type WarnRuleKind = (typeof WARN_RULE_KINDS)[number];

/** Decree-Law 33/2021 Art 39(1)(a) and (b). */
export type WarnRung = "caution" | "warning";

/** One counted day: a date and the minutes that make it count. */
export interface WarnFact { date: string; minutes: number }

export interface WarnRuleConfig {
  id: WarnRuleKind;
  enabled: boolean;
  /** This many events inside the window ask for a letter. */
  threshold: number;
  windowDays: number;
}

/** The suspension maximum quoted from Art 39(1)(d). */
export const SUSPENSION_MAX_DAYS = 14;
export const SUSPENSION_SOURCE =
  "Decree-Law 33/2021 Art 39(1)(d), quoted in docs/research/" +
  "2026-11-29-uae-warnings-discipline.md section 2.1";

/** Structural bounds on a number HR enters (not legal limits). */
export const DEDUCTION_CAP_DAYS_BOUNDS = { min: 1, max: 31 } as const;
export const DEDUCTION_CAP_PERCENT_BOUNDS = { min: 0.01, max: 100 } as const;

/** Drop the days an accepted justification explains (24bl, 24bj 8). */
export function dropJustified(facts: readonly WarnFact[],
  justified: ReadonlySet<string>): WarnFact[] {
  return facts.filter((f) => !justified.has(f.date));
}

/** The facts inside the window that ends on `today` (inclusive). */
export function inWindow(facts: readonly WarnFact[], today: string,
  windowDays: number): WarnFact[] {
  return facts.filter((f) => f.date <= today &&
    daysBetween(f.date, today) < windowDays);
}

/**
 * Where the next letter sits on the ladder. `issuedOn` are the dates
 * of the person's issued letters; only those inside `ladderDays` count.
 * When every step is used the ladder has ended and the last rung is
 * repeated; the next step is then left to HR.
 */
export function ladderStep(issuedOn: readonly string[],
  ladder: readonly WarnRung[], ladderDays: number, today: string):
  { rung: WarnRung; nextRung: WarnRung | null; ended: boolean } {
  const used = issuedOn.filter((d) => d <= today &&
    daysBetween(d, today) <= ladderDays).length;
  const last = Math.max(ladder.length - 1, 0);
  const at = Math.min(used, last);
  return { rung: ladder[at] ?? "warning",
    nextRung: used < last ? ladder[used + 1] ?? null : null,
    ended: used > last };
}

export interface WarnSuggestion {
  ruleId: WarnRuleKind;
  facts: WarnFact[];
  threshold: number;
  windowDays: number;
  /** The latest event: the discovery clock starts there. */
  lastDate: string;
  /** Days left before the discovery limit; negative once past. */
  discoverLeft: number;
}

/**
 * One rule's suggestion, or null. The facts must already have the
 * justified days removed. A date a case already used (booked, issued,
 * declined or taken back) is not counted again, so a decline does not
 * return until new events arrive.
 */
export function suggestFor(rule: WarnRuleConfig,
  facts: readonly WarnFact[], used: ReadonlySet<string>, today: string,
  discoverDays: number): WarnSuggestion | null {
  if (!rule.enabled || rule.threshold < 1) return null;
  const fresh = inWindow(facts, today, rule.windowDays)
    .filter((f) => !used.has(f.date))
    .sort((a, b) => a.date.localeCompare(b.date));
  const last = fresh.at(-1);
  if (last === undefined || fresh.length < rule.threshold) return null;
  return { ruleId: rule.id, facts: fresh, threshold: rule.threshold,
    windowDays: rule.windowDays, lastDate: last.date,
    discoverLeft: discoverDays - daysBetween(last.date, today) };
}

/** Days left on the 60-day clock once the statement is recorded. */
export const imposeLeft = (statementOn: string | null, imposeDays: number,
  today: string): number | null => statementOn === null ? null
  : imposeDays - daysBetween(statementOn, today);

/** Reason codes the screens turn into words. */
export type SanctionReason =
  | "deduction-cap-asked-for"
  | "deduction-amount-open"
  | "suspension-pay-open"
  | "dismissal-through-exit"
  | "days-required"
  | "above-quoted-maximum"
  | "above-entered-cap";

export type SanctionKind = "deduction" | "suspension" | "dismissal";
export const SANCTION_KINDS: readonly SanctionKind[] =
  ["deduction", "suspension", "dismissal"];

/** What HR has entered for the deduction; null means asked for. */
export interface EnteredDeductionCap {
  capDays: number | null;
  capPercent: number | null;
}

export interface SanctionCheck {
  kind: SanctionKind;
  /** checked: compared with a number; not-computed: no number to
   * compare with; not-applicable: the sanction carries no number. */
  status: "checked" | "not-computed" | "not-applicable";
  /** True when `days` is over the number it was compared with. */
  over: boolean;
  limitDays: number | null;
  /** Where the number came from. */
  limitSource: "quoted-law" | "entered-by-hr" | null;
  limitSourceText: string | null;
  /** The money is never worked out here. */
  amount: { status: "not-computed"; reason: SanctionReason };
  reason: SanctionReason | null;
}

const notComputed = (reason: SanctionReason): SanctionCheck["amount"] =>
  ({ status: "not-computed", reason });

/**
 * Check a sanction's day count against the number the repo can stand
 * on. Never computes an amount, never says the sanction is lawful.
 */
export function checkSanction(kind: SanctionKind, days: number | null,
  deduction: EnteredDeductionCap): SanctionCheck {
  const base = { kind, over: false, limitDays: null as number | null,
    limitSource: null as SanctionCheck["limitSource"],
    limitSourceText: null as string | null };
  if (kind === "dismissal") {
    return { ...base, status: "not-applicable", reason:
      "dismissal-through-exit", amount: notComputed(
        "dismissal-through-exit") };
  }
  if (days === null || days < 1) {
    return { ...base, status: "not-computed", reason: "days-required",
      amount: notComputed(kind === "suspension" ? "suspension-pay-open"
        : "deduction-amount-open") };
  }
  if (kind === "suspension") {
    const over = days > SUSPENSION_MAX_DAYS;
    return { ...base, status: "checked", over, limitDays:
      SUSPENSION_MAX_DAYS, limitSource: "quoted-law",
    limitSourceText: SUSPENSION_SOURCE,
    reason: over ? "above-quoted-maximum" : "suspension-pay-open",
    amount: notComputed("suspension-pay-open") };
  }
  if (deduction.capDays === null) {
    return { ...base, status: "not-computed",
      reason: "deduction-cap-asked-for",
      amount: notComputed("deduction-amount-open") };
  }
  const over = days > deduction.capDays;
  return { ...base, status: "checked", over, limitDays: deduction.capDays,
    limitSource: "entered-by-hr", limitSourceText: null,
    reason: over ? "above-entered-cap" : "deduction-amount-open",
    amount: notComputed("deduction-amount-open") };
}

/** True when the entered numbers are inside the structural bounds. */
export function deductionCapValid(c: EnteredDeductionCap): boolean {
  const d = c.capDays;
  const p = c.capPercent;
  const dOk = d === null || (Number.isInteger(d) &&
    d >= DEDUCTION_CAP_DAYS_BOUNDS.min && d <= DEDUCTION_CAP_DAYS_BOUNDS.max);
  const pOk = p === null || (Number.isFinite(p) &&
    p >= DEDUCTION_CAP_PERCENT_BOUNDS.min &&
    p <= DEDUCTION_CAP_PERCENT_BOUNDS.max);
  return dOk && pOk;
}

export interface WarnTemplate { en: string; ar: string }

/** Fill `{token}` placeholders; an unknown one stays visible. */
export const fillTemplate = (text: string,
  vars: Readonly<Record<string, string>>): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => vars[k] ?? all);

const RUNG_WORD: Record<WarnRung, WarnTemplate> = {
  caution: { en: "written caution", ar: "لفت نظر كتابي" },
  warning: { en: "written warning", ar: "إنذار كتابي" },
};

const RULE_WORD: Record<WarnRuleKind, WarnTemplate> = {
  late: { en: "late arrival", ar: "التأخر عن الحضور" },
  absence: { en: "absence without a justification",
    ar: "غياب دون مبرر" },
  short: { en: "hours below the standard day",
    ar: "ساعات أقل من يوم العمل المعتاد" },
};

export const rungWord = (r: WarnRung, lang: "en" | "ar"): string =>
  RUNG_WORD[r][lang];
export const ruleWord = (r: WarnRuleKind, lang: "en" | "ar"): string =>
  RULE_WORD[r][lang];

/** The prepared wording of a letter (the client may replace it). */
export const DEFAULT_LETTER: WarnTemplate = {
  en: "{date}\n\nDisciplinary notice: {rung}\nReference {reference}\n\n" +
    "To: {name}, {role}\nStaff number {number}\n\nDear {name},\n\n" +
    "{company} gives you this {rung}.\n\nWhat is attributed to you: " +
    "{facts}.\n\nYou were told of this in writing and your statement was " +
    "heard. Your statement and this letter are kept in your personal " +
    "file. You may raise a grievance with the management of {company} " +
    "against this letter, and you will be told the outcome.\n\n{next}" +
    "\n\nYours sincerely,\n\nHuman Resources\n{company}",
  ar: "{date}\n\nإشعار تأديبي: {rung}\nالمرجع {reference}\n\n" +
    "إلى: {name}، {role}\nالرقم الوظيفي {number}\n\nالسيد/ة {name}،\n\n" +
    "تُصدر {company} بحقك: {rung}.\n\nما يُنسب إليك: {facts}.\n\n" +
    "أُبلغت بذلك كتابةً وسُمعت أقوالك. تُحفظ أقوالك وهذا الخطاب في " +
    "ملفك الشخصي. يحق لك تقديم تظلّم إلى إدارة {company} ضد هذا " +
    "الخطاب، وسيُبلَّغ إليك بنتيجته.\n\n{next}\n\n" +
    "وتفضلوا بقبول فائق الاحترام،\n\nالموارد البشرية\n{company}",
};

export interface LetterInput {
  name: WarnTemplate;
  number: string;
  role: WarnTemplate;
  company: WarnTemplate;
  reference: string;
  on: string;
  rung: WarnRung;
  nextRung: WarnRung | null;
  ladderEnded: boolean;
  ruleId: WarnRuleKind | "manual";
  evidence: readonly string[];
  windowDays: number;
}

function factsLine(i: LetterInput, lang: "en" | "ar"): string {
  const dates = i.evidence.join(", ");
  const n = String(i.evidence.length);
  if (i.ruleId === "manual") {
    return lang === "en" ? `the matter recorded on ${dates}`
      : `الواقعة المسجلة في ${dates}`;
  }
  const w = ruleWord(i.ruleId, lang);
  return lang === "en"
    ? `${n} event(s) of ${w} in the last ${i.windowDays} days, on ${dates}`
    : `عدد الوقائع (${w}): ${n} خلال آخر ${i.windowDays} يومًا، في ${dates}`;
}

function nextLine(i: LetterInput, lang: "en" | "ar"): string {
  if (i.nextRung === null || i.ladderEnded) {
    return lang === "en" ? "If this happens again, a further step may " +
      "follow under the penalty regulation."
      : "في حال تكرار ذلك، قد تُتخذ خطوة أخرى بموجب لائحة الجزاءات.";
  }
  const r = rungWord(i.nextRung, lang);
  return lang === "en"
    ? `If this happens again, the next step is a ${r}.`
    : `في حال تكرار ذلك، فإن الخطوة التالية هي ${r}.`;
}

/** Both languages of the letter from the template in force. */
export function composeLetter(i: LetterInput,
  template: WarnTemplate | null): WarnTemplate {
  const tpl = template ?? DEFAULT_LETTER;
  const one = (lang: "en" | "ar"): string => fillTemplate(tpl[lang], {
    date: i.on, name: i.name[lang], number: i.number, role: i.role[lang],
    company: i.company[lang], reference: i.reference,
    rung: rungWord(i.rung, lang), facts: factsLine(i, lang),
    next: nextLine(i, lang),
    rule: i.ruleId === "manual" ? "" : ruleWord(i.ruleId, lang) });
  return { en: one("en"), ar: one("ar") };
}
