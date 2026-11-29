import { parseAmountInput } from "../i18n/amount-input";
import { isFils } from "../payrun/flow/model";
import {
  NATIONALITY_ANY,
  whyNotExtras,
  type Allowance,
  type ExtrasWhy,
  type HireChainId,
  type HireExtras,
  type LibEntry,
  type Package,
} from "./model";

/**
 * The request form's new fields as typed (text), and their way into a
 * `HireExtras`. A refusal names the problem; the form says it in the
 * page's language.
 */
export interface ExtrasForm {
  templateId: string;
  title: string;
  pkg: Record<Allowance, string>;
  years: string;
  nationality: string;
  reasonNote: string;
}

/** Whole fils from a typed amount of dirhams; null when it is not one. */
export function filsOfText(text: string): number | null {
  if (text.trim() === "") return 0;
  try {
    const n = Number(parseAmountInput(text));
    return isFils(n) ? n : null;
  } catch {
    return null;
  }
}

const fmt = (n: number): string => n === 0 ? ""
  : (n / 100).toFixed(2).replace(/\.00$/, "");

export function formOf(x: HireExtras | null, e: LibEntry | undefined):
  ExtrasForm {
  return { templateId: x?.templateId ?? e?.id ?? "", title: x?.title ?? "",
    pkg: { basic: fmt(x?.pkg.basic ?? 0), housing: fmt(x?.pkg.housing ?? 0),
      transport: fmt(x?.pkg.transport ?? 0), other: fmt(x?.pkg.other ?? 0) },
    years: String(x?.yearsMin ?? e?.yearsMin ?? 2),
    nationality: x?.nationality ?? NATIONALITY_ANY,
    reasonNote: x?.reasonNote ?? "" };
}

export function extrasOf(f: ExtrasForm, chain: HireChainId):
  { ok: true; extras: HireExtras } | { ok: false; why: ExtrasWhy } {
  const parts = (["basic", "housing", "transport", "other"] as const)
    .map((k) => [k, filsOfText(f.pkg[k])] as const);
  if (parts.some(([, v]) => v === null)) return { ok: false,
    why: "bad-package" };
  const pkg = Object.fromEntries(parts) as Package;
  const years = f.years.trim() === "" ? 0 : Number(f.years);
  const extras: HireExtras = { templateId: f.templateId, title: f.title,
    pkg, yearsMin: years, nationality: f.nationality,
    reasonNote: f.reasonNote.trim(), chain };
  const why = whyNotExtras(extras);
  return why === null ? { ok: true, extras } : { ok: false, why };
}

/** The fields as they stand, not checked: a saved draft keeps them. */
export function rawExtras(f: ExtrasForm, chain: HireChainId): HireExtras {
  const n = (k: Allowance): number => filsOfText(f.pkg[k]) ?? 0;
  return { templateId: f.templateId, title: f.title,
    pkg: { basic: n("basic"), housing: n("housing"),
      transport: n("transport"), other: n("other") },
    yearsMin: Number.isInteger(Number(f.years)) ? Number(f.years) : 0,
    nationality: f.nationality, reasonNote: f.reasonNote.trim(), chain };
}
