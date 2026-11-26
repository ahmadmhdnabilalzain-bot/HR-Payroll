import type { SifBucket } from "@payroll/contract";
import { fils, type Allowance, type AllowanceKind, type Fils } from
  "@payroll/engine";

/** SIF bucket to the engine's allowance kind (others are skipped). */
const KIND: Partial<Record<SifBucket, AllowanceKind>> = {
  housing: "housing", conveyance: "conveyance", medical: "medical",
  passage: "passage", otherAllowances: "other", fixed: "other",
};

/**
 * Stored salary components to the engine's monthly pay (the component
 * rules of Plan 11's `toPayslipInput`, created here because Plan 11 is
 * not merged): `basic` is the basic; other fixed and allowance buckets
 * are allowances; overtime and leave encashment buckets are skipped
 * (they are not monthly pay).
 */
export function mapComponentsToPay(components: { code: string;
  amount: Fils; sifBucket: SifBucket }[]): { basicMonthly: Fils;
  allowances: Allowance[]; skipped: string[] } {
  let basic = 0n;
  const allowances: Allowance[] = [];
  const skipped: string[] = [];
  for (const c of components) {
    if (c.code === "basic") {
      basic += c.amount;
      continue;
    }
    const kind = KIND[c.sifBucket];
    if (kind === undefined) skipped.push(c.code);
    else allowances.push({ code: c.code, kind, monthly: c.amount });
  }
  return { basicMonthly: fils(basic), allowances, skipped };
}
