/**
 * The forbidden-wording lists, English and Arabic, group by group.
 * The English lists mirror the BANNED patterns in the web tests (no
 * "compliant", "approved", "certified", "guaranteed", no "lawful",
 * no "law requires") and the salary-file wording for a tenant that is
 * excluded from the WPS (tenant-wps test). The Arabic lists are the
 * same ideas in Arabic. An Arabic word can be a homograph (موافقة is
 * both "approval" and "consent"); the audit allows such a key one by
 * one, with the reason written next to it, never by loosening a list.
 */

/**
 * Text as the Arabic patterns see it: marks (harakat, shadda, tanween)
 * and tatweel removed, the alef and hamza forms folded, alef maksura
 * as ya. The patterns below are written in this folded form.
 */
export function foldArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/[ئى]/g, "ي");
}

/**
 * A word built from stems: not inside a longer word, with the common
 * attached prefixes (و ف ب ل ك س, the article ال) and suffixes
 * (pronouns, dual and plural endings) allowed. `\b` never works next
 * to Arabic letters, so the edges are letter lookarounds.
 */
function word(stems: readonly string[]): RegExp {
  return new RegExp("(?<!\\p{L})[وفبلكس]{0,2}(?:ال)?" +
    `(?:${stems.join("|")})` +
    "(?:ها|هم|كم|نا|ان|ين|ون|وا|ات|[هكةا])?(?!\\p{L})", "gu");
}

export interface ForbiddenGroup {
  readonly id: string;
  readonly label: string;
  readonly patterns: readonly RegExp[];
  /** True: shown only to a tenant on the WPS route (register SP01). */
  readonly wpsRouteOnly?: boolean;
}

/** Arabic lists. Patterns are for text passed through foldArabic. */
export const FORBIDDEN_AR: readonly ForbiddenGroup[] = [
  { id: "approved", label: "approved (use sign off, book or decline)",
    patterns: [
      word(["اعتماد", "اعتمد", "اعتمدت", "اعتمدنا", "يعتمد", "تعتمد",
        "نعتمد", "معتمد", "موافقة", "موافقات", "موافقت", "موافق", "يوافق",
        "توافق", "نوافق", "اوافق", "وافق", "وافقت", "وافقنا",
        "تصديق"]),
      /(?<!\p{L})(?:تمت|تم)\s+(?:ال)?مصادقة|مصادق\s+عليه/gu,
    ] },
  { id: "compliant", label: "compliant, compliance",
    patterns: [
      word(["ممتثل", "ممتثلة", "امتثال", "يمتثل", "تمتثل", "امتثلت"]),
      new RegExp("متوافق(?:ة|ون)?\\s+مع\\s+(?:ال)?(?:قانون|نظام|" +
        "انظمة|لوائح|لائحة|متطلبات|تشريع)", "gu"),
      new RegExp("مطابق(?:ة|ون)?\\s+(?:ل|مع)\\s*(?:ال|ل)?(?:قانون|" +
        "نظام|انظمة|لوائح|لائحة|متطلبات)", "gu"),
    ] },
  { id: "lawful", label: "lawful, legal",
    patterns: [
      word(["قانوني", "قانونية", "قانونيا", "مشروعية"]),
      /يتوافق\s+مع\s+(?:ال)?قانون/gu,
    ] },
  { id: "law-requires", label: "the law requires, mandatory",
    patterns: [
      new RegExp("(?:يشترط|يلزم|يوجب|يفرض|ينص|يقضي|تشترط|تلزم|توجب|" +
        "تفرض|تنص|تقضي)\\s+(?:ال)?قانون", "gu"),
      new RegExp("(?<!\\p{L})(?:ال)?قانون\\s+(?:يشترط|يلزم|يوجب|يفرض|" +
        "ينص|يقضي)", "gu"),
      word(["الزامي", "الزامية", "الزاميا"]),
    ] },
  { id: "certified", label: "certified",
    patterns: [word(["مصدق", "مصدقة", "مصدقون"])] },
  { id: "guaranteed", label: "guaranteed",
    patterns: [word(["مضمون", "مضمونة", "نضمن", "يضمن", "تضمن",
      "مكفول", "مكفولة"])] },
  { id: "wps", label: "WPS wording for a tenant off the WPS route",
    wpsRouteOnly: true,
    patterns: [
      /حماية\s+(?:ال)?اجور|حماية\s+(?:ال)?اجر/gu,
      /\bWPS\b/g,
      /\bSIF\b/g,
    ] },
];

/** English lists, the same groups, mirrored from the web tests. */
export const FORBIDDEN_EN: readonly ForbiddenGroup[] = [
  { id: "approved", label: "approved",
    patterns: [/\b(approved|approve|approves)\b/i] },
  { id: "compliant", label: "compliant, compliance",
    patterns: [/\b(compliant|compliance|complies)\b/i] },
  { id: "lawful", label: "lawful, legal",
    patterns: [/\b(lawful|legally|legal)\b/i] },
  { id: "law-requires", label: "the law requires, mandatory",
    patterns: [/law requires|required by law|\bmandatory\b/i] },
  { id: "certified", label: "certified", patterns: [/\bcertified\b/i] },
  { id: "guaranteed", label: "guaranteed",
    patterns: [/\bguaranteed?\b/i] },
  { id: "wps", label: "WPS wording for a tenant off the WPS route",
    wpsRouteOnly: true,
    patterns: [/Wage Protection|\bWPS\b|\bSIF\b/] },
];

/** The words that match, from one text, for one group. */
export function matchesOf(group: ForbiddenGroup, text: string): string[] {
  const out: string[] = [];
  for (const p of group.patterns) {
    const re = new RegExp(p.source, p.flags.includes("g") ? p.flags
      : `${p.flags}g`);
    for (const m of text.matchAll(re)) out.push(m[0].trim());
  }
  return out;
}
