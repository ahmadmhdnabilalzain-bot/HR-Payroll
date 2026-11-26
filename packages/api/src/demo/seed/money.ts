import type { Allowance, Fils } from "@payroll/engine";
import { BACK_PAY_RAISE, type DemoEmployee } from "@payroll/demo-data";

/** Fils to the wire's "1234.56". */
export function money(f: bigint): string {
  const neg = f < 0n;
  const a = neg ? -f : f;
  return `${neg ? "-" : ""}${a / 100n}.${String(a % 100n).padStart(2, "0")}`;
}

const BUCKET: Record<Allowance["kind"], string> = {
  housing: "housing", conveyance: "conveyance", medical: "medical",
  passage: "passage", other: "otherAllowances" };

const LABEL: Record<string, [string, string]> = {
  housing: ["Housing allowance", "بدل سكن"],
  transport: ["Transport allowance", "بدل مواصلات"],
  phone: ["Phone allowance", "بدل هاتف"],
};

export interface Component { code: string; label: string;
  labelAr: string | null; amount: string; sifBucket: string }

/** The employee's salary as API components (basic is the EDR fixed). */
export function componentsOf(e: DemoEmployee, basic?: Fils): Component[] {
  return [{ code: "basic", label: "Basic salary", labelAr: "الراتب الأساسي",
    amount: money(basic ?? e.basicMonthly), sifBucket: "fixed" },
  ...e.allowances.map((a) => ({ code: a.code,
    label: LABEL[a.code]?.[0] ?? a.code,
    labelAr: LABEL[a.code]?.[1] ?? null, amount: money(a.monthly),
    sifBucket: BUCKET[a.kind] }))];
}

/** The back-pay case's salary before the raise was entered. */
export function oldComponentsOf(e: DemoEmployee): Component[] {
  return componentsOf(e, (e.basicMonthly - BACK_PAY_RAISE) as Fils);
}
