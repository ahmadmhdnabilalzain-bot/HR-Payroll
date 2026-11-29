import { z } from "zod";
import { text } from "./primitives";

/**
 * The typed chart of accounts (spec 3.2, Appendix A). An account has a
 * type, a normal side, a class and the modes it is active in. Balances
 * are signed, debit minus credit (`LedgerMoney`); a balance on the side
 * opposite the normal side is shown with its sign, never hidden.
 * Account names carry none of the banned wording (spec 3.2, 3.17: a
 * scan reads the names; the list lives in the scan, not here).
 */
export const AccountType = z.enum(["asset", "liability", "equity",
  "income", "expense"]);
export type AccountType = z.infer<typeof AccountType>;

export const NormalSide = z.enum(["debit", "credit"]);
export type NormalSide = z.infer<typeof NormalSide>;

/** `pay-confidential` carries pay in aggregate only (spec 3.3). */
export const AccountClass = z.enum(["normal", "pay-confidential", "tax",
  "clearing"]);
export type AccountClass = z.infer<typeof AccountClass>;

/** Sub-ledger (bank, insurer) or books (SME, later). */
export const LedgerMode = z.enum(["sub-ledger", "books"]);
export type LedgerMode = z.infer<typeof LedgerMode>;

/** Which sector profile an account belongs to; null is every profile. */
export const AccountProfile = z.enum(["insurer"]);
export type AccountProfile = z.infer<typeof AccountProfile>;

/**
 * Corporate tax tag of an expense account (spec 3.8). `not-applicable`
 * is the tax expense itself, which is never an add-back.
 */
export const CtTag = z.enum(["deductible", "non-deductible-fine",
  "entertainment-partial", "donation-review", "capital", "interest",
  "related-party-review", "not-applicable"]);
export type CtTag = z.infer<typeof CtTag>;

export const AccountCode = z.string().regex(/^\d{4}$/);
export type AccountCode = z.infer<typeof AccountCode>;

/** A short code, as `SR`, `RC`: letters, digits and hyphens. */
export const TaxCodeKey = z.string().regex(/^[A-Z][A-Z0-9-]{0,7}$/);

/** Where an account is shown: its own line, or net against another. */
export const Presentation = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("own-line") }),
  z.object({ kind: z.literal("net-against"), code: AccountCode }),
]);
export type Presentation = z.infer<typeof Presentation>;

/**
 * What a wrong-side balance does: `show` prints it with its sign;
 * `block-close` is an exception that blocks the month-end control.
 */
export const WrongSide = z.enum(["show", "block-close"]);
export type WrongSide = z.infer<typeof WrongSide>;

export const ChartAccount = z.strictObject({
  code: AccountCode,
  name: text(1, 120),
  /** Required (R31). A draft until a native reader signs it off. */
  nameAr: text(1, 120),
  nameArReviewed: z.boolean(),
  type: AccountType,
  normalSide: NormalSide,
  /** True when the normal side is opposite the type's natural side. */
  contra: z.boolean(),
  class: AccountClass,
  modes: z.array(LedgerMode).min(1).max(2),
  /** Null: every profile. */
  profile: AccountProfile.nullable(),
  /** Required for an expense account, null for every other type. */
  ctTag: CtTag.nullable(),
  defaultTaxCode: TaxCodeKey.nullable(),
  /** Per mode; required for a contra account in every mode it serves. */
  presentation: z.strictObject({
    "sub-ledger": Presentation.optional(),
    books: Presentation.optional(),
  }),
  wrongSide: WrongSide,
});
export type ChartAccount = z.infer<typeof ChartAccount>;

/** The side an account of this type is normally on (not contra). */
export function naturalSide(type: AccountType): NormalSide {
  return type === "asset" || type === "expense" ? "debit" : "credit";
}

export const ChartTemplateId = z.enum(["bank", "insurer", "sme"]);
export type ChartTemplateId = z.infer<typeof ChartTemplateId>;

/** How a template picks accounts from the core list (data, not code). */
export const ChartTemplateDef = z.strictObject({
  id: ChartTemplateId,
  title: text(1, 80),
  /** The modes the template serves. */
  modes: z.array(LedgerMode).min(1).max(2),
  /** The profile-only accounts it includes (the insurer's). */
  profiles: z.array(AccountProfile).max(4),
});
export type ChartTemplateDef = z.infer<typeof ChartTemplateDef>;

/** A resolved template: its definition and the accounts it holds. */
export const ChartTemplate = ChartTemplateDef.extend({
  accounts: z.array(ChartAccount).min(1).max(500),
}).superRefine((t, ctx) => {
  for (const p of chartProblems(t)) {
    ctx.addIssue({ code: "custom", message: p.message, path: p.path });
  }
});
export type ChartTemplate = z.infer<typeof ChartTemplate>;

interface Problem { message: string; path: (string | number)[] }

/** Every rule a chart must keep; pure, so tests can also call it. */
export function chartProblems(t: {
  modes: readonly LedgerMode[];
  accounts: readonly ChartAccount[];
}): Problem[] {
  const out: Problem[] = [];
  const codes = new Set<string>();
  t.accounts.forEach((a, i) => {
    const at = (k: string) => ["accounts", i, k];
    if (codes.has(a.code)) {
      out.push({ message: `duplicate code ${a.code}`, path: at("code") });
    }
    codes.add(a.code);
    const natural = naturalSide(a.type);
    const expected = a.contra ? (natural === "debit" ? "credit" : "debit")
      : natural;
    if (a.normalSide !== expected) {
      out.push({ message: `${a.code}: normal side does not match its type ` +
        "and contra flag", path: at("normalSide") });
    }
    if ((a.type === "expense") !== (a.ctTag !== null)) {
      out.push({ message: `${a.code}: only an expense has a CT tag`,
        path: at("ctTag") });
    }
    if (!a.modes.some((m) => t.modes.includes(m))) {
      out.push({ message: `${a.code}: no mode in common with the template`,
        path: at("modes") });
    }
    if (a.contra || a.class === "clearing") {
      for (const m of a.modes.filter((x) => t.modes.includes(x))) {
        if (a.presentation[m] === undefined) {
          out.push({ message: `${a.code}: no presentation for ${m}`,
            path: at("presentation") });
        }
      }
    }
    if (a.wrongSide === "block-close" && a.class !== "clearing") {
      out.push({ message: `${a.code}: only a clearing account blocks`,
        path: at("wrongSide") });
    }
  });
  t.accounts.forEach((a, i) => {
    for (const m of ["sub-ledger", "books"] as const) {
      const p = a.presentation[m];
      if (p?.kind === "net-against" && t.modes.includes(m) &&
        a.modes.includes(m) && !codes.has(p.code)) {
        out.push({ message: `${a.code}: nets against ${p.code}, which is ` +
          "not in the template", path: ["accounts", i, "presentation"] });
      }
    }
  });
  return out;
}
