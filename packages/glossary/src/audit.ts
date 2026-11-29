import { FORBIDDEN_AR, FORBIDDEN_EN, foldArabic, matchesOf,
  type ForbiddenGroup } from "./forbidden";

/** A catalogue message: a string, or plural forms by CLDR category. */
export type Value = string | Readonly<Record<string, string>>;
export type Flat = Readonly<Record<string, Value>>;

/** One gap. `kind` says which check; `key` is "namespace.key". */
export interface Finding {
  readonly kind: string;
  readonly key: string;
  readonly detail: string;
}

/** Why a finding is accepted (a homograph, an intended Latin word). */
export interface Allowance {
  readonly kind: string;
  readonly key: string;
  readonly reason: string;
}

export const AR_PLURAL_FORMS: readonly string[] = ["zero", "one", "two",
  "few", "many", "other"];

export const findingId = (f: Pick<Finding, "kind" | "key">): string =>
  `${f.kind} ${f.key}`;

export const textsOf = (v: Value): string[] =>
  typeof v === "string" ? [v] : Object.values(v);

const placeholdersOf = (texts: readonly string[]): string[] =>
  [...new Set(texts.flatMap((s) =>
    [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "")))].sort();

/** Latin words that are meant to stay Latin inside Arabic copy. */
export const LATIN_OK: RegExp = new RegExp("\\b(?:PDF|CSV|XLSX|JSON|XML|" +
  "SIF|WPS|IBAN|VAT|TRN|AED|SMS|SSO|MFA|QR|URL|API|HR|IT|GM|ID|OK|IP|" +
  "PIN|OTP|UAE|KPI|GL|ERP|SLA|AML|KYC|SWIFT|BIC|TOTP|CBUAE|MOHRE|" +
  "GPSSA|PNG|JPEG|JPG|DNS|AE)\\b", "g");

/** Missing and extra keys, wrong shapes, empty text. */
export function structure(en: Flat, ar: Flat): Finding[] {
  const out: Finding[] = [];
  const add = (kind: string, key: string, detail: string): void => {
    out.push({ kind, key, detail });
  };
  for (const [key, e] of Object.entries(en)) {
    const a = ar[key];
    if (a === undefined) { add("missing-key", key, "no Arabic"); continue; }
    if (typeof e === "string" && typeof a !== "string") {
      add("shape", key, "English is text, Arabic is plural forms");
    } else if (typeof e !== "string" && typeof a === "string") {
      add("shape", key, "English is plural forms, Arabic is text");
    } else if (typeof e !== "string" && typeof a !== "string") {
      const lack = AR_PLURAL_FORMS.filter((f) => a[f] === undefined);
      if (lack.length > 0) add("shape", key, `Arabic lacks ${lack.join()}`);
    }
    if (textsOf(a).some((s) => s.trim() === "")) {
      add("empty", key, "empty Arabic text");
    }
  }
  for (const key of Object.keys(ar)) {
    if (en[key] === undefined) add("extra-key", key, "not in English");
  }
  return out;
}

/** The same {placeholders} in both languages (all forms together). */
export function placeholders(en: Flat, ar: Flat): Finding[] {
  const out: Finding[] = [];
  for (const [key, e] of Object.entries(en)) {
    const a = ar[key];
    if (a === undefined) continue;
    const pe = placeholdersOf(textsOf(e));
    const pa = placeholdersOf(textsOf(a));
    if (pe.join() !== pa.join()) {
      out.push({ kind: "placeholder", key,
        detail: `en {${pe.join()}} ar {${pa.join()}}` });
    }
  }
  return out;
}

/**
 * Arabic text that is still English: no Arabic letter at all
 * ("english-only"), or Latin words beside Arabic that are not on the
 * intended list ("english-mixed"). Placeholders are not words.
 */
export function leaks(ar: Flat): Finding[] {
  const out: Finding[] = [];
  for (const [key, v] of Object.entries(ar)) {
    const words = new Set<string>();
    let onlyLatin = false;
    for (const raw of textsOf(v)) {
      const text = raw.replace(/\{\w+\}/g, " ").replace(LATIN_OK, " ");
      const latin = text.match(/[A-Za-z]{2,}/g) ?? [];
      for (const w of latin) words.add(w);
      if (latin.length > 0 && !/\p{Script=Arabic}/u.test(text)) {
        onlyLatin = true;
      }
    }
    if (words.size === 0) continue;
    out.push({ kind: onlyLatin ? "english-only" : "english-mixed", key,
      detail: [...words].join(" ") });
  }
  return out;
}

/**
 * Forbidden wording. `wpsRoute` false is the case that matters: a
 * tenant off the WPS route sees no WPS wording, so every message that
 * is not WPS-only is scanned (the caller names the WPS-only keys).
 */
export function forbidden(flat: Flat, lang: "en" | "ar",
  wpsOnlyKeys: ReadonlySet<string>): Finding[] {
  const groups: readonly ForbiddenGroup[] =
    lang === "ar" ? FORBIDDEN_AR : FORBIDDEN_EN;
  const out: Finding[] = [];
  for (const [key, v] of Object.entries(flat)) {
    for (const g of groups) {
      if (g.wpsRouteOnly === true && wpsOnlyKeys.has(key)) continue;
      const hits = new Set<string>();
      for (const raw of textsOf(v)) {
        const text = lang === "ar" ? foldArabic(raw) : raw;
        for (const m of matchesOf(g, text)) hits.add(m);
      }
      if (hits.size > 0) {
        out.push({ kind: `${lang}-${g.id}`, key,
          detail: [...hits].join(" | ") });
      }
    }
  }
  return out;
}

export interface AuditResult {
  /** Gaps that are not allowed. */
  readonly open: readonly Finding[];
  /** Gaps an allowance accepts, with the reason. */
  readonly allowed: readonly (Finding & { readonly reason: string })[];
  /** Allowances that matched nothing (stale). */
  readonly unusedAllowances: readonly Allowance[];
}

export interface AuditInput {
  readonly en: Flat;
  readonly ar: Flat;
  /** Keys that exist only for the WPS route. */
  readonly wpsOnlyKeys: ReadonlySet<string>;
  readonly allow: readonly Allowance[];
}

/** Every check, then the allowances applied. Sorted, so diffs are small. */
export function auditCatalogs(input: AuditInput): AuditResult {
  const all = [
    ...structure(input.en, input.ar),
    ...placeholders(input.en, input.ar),
    ...leaks(input.ar),
    ...forbidden(input.ar, "ar", input.wpsOnlyKeys),
    ...forbidden(input.en, "en", input.wpsOnlyKeys),
  ];
  const allowBy = new Map(input.allow.map((a) => [findingId(a), a]));
  const used = new Set<string>();
  const open: Finding[] = [];
  const allowed: (Finding & { reason: string })[] = [];
  for (const f of all) {
    const a = allowBy.get(findingId(f));
    if (a === undefined) open.push(f);
    else { used.add(findingId(f)); allowed.push({ ...f, reason: a.reason }); }
  }
  const cmp = (x: Finding, y: Finding): number =>
    findingId(x).localeCompare(findingId(y));
  return { open: open.sort(cmp), allowed: allowed.sort(cmp),
    unusedAllowances: input.allow.filter((a) => !used.has(findingId(a))) };
}
