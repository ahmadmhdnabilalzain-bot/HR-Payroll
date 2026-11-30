import type { Person } from "../../../demo/data/people-types";
import type { PayslipView } from "../../../demo/data/people-types";
import type { BuilderColumn, ColKind, DatasetCtx, Words }
  from "../types";

/** A pair of words, English then Arabic. */
export const w = (en: string, ar: string): Words => ({ en, ar });

/** A column, in one line. */
export function col(id: string, en: string, ar: string, kind: ColKind,
  pay?: boolean): BuilderColumn {
  return { id, label: w(en, ar), kind,
    ...(pay === true ? { pay: true } : {}) };
}

/** Everyone on the roster, in the demo's own order. */
export const peopleOf = (ctx: DatasetCtx): readonly Person[] =>
  ctx.data.people.people();

/** The latest payslip of a person, or null (not on the run). */
export const slipOf = (ctx: DatasetCtx, id: string): PayslipView | null =>
  ctx.data.people.payslip(id);

/** Sum of a payslip's lines of one kind and group, in fils. */
export function lineSum(s: PayslipView | null, group: "earning" |
  "deduction", kinds: readonly string[]): bigint | null {
  if (s === null) return null;
  return s.lines.filter((l) => l.group === group &&
    kinds.includes(l.kind)).reduce<bigint>((n, l) => n + l.amountFils, 0n);
}
