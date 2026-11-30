import {
  DEMO_LABELS, employeeById, isDemoLabelKey, type DemoCompany,
} from "@payroll/demo-data";
import { ApiError } from "../api";
import type { Bi } from "../views";

/** The same English text in both slots (no Arabic exists for it). */
export const biOf = (text: string): Bi => ({ en: text, ar: text });

/** A demo label in both languages; an unknown key fails loudly. */
export function labelBi(key: string): Bi {
  if (!isDemoLabelKey(key)) throw new ApiError("INVALID", `label ${key}`);
  return { en: DEMO_LABELS.en[key], ar: DEMO_LABELS.ar[key] };
}

export function nameBi(c: DemoCompany, employeeId: string): Bi {
  const e = employeeById(c, employeeId);
  return { en: e.fullName, ar: e.fullNameAr ?? e.fullName };
}

export const jobBi = (jobKey: string): Bi => labelBi(`job.${jobKey}`);

export function titleOfEmployee(c: DemoCompany, employeeId: string): Bi {
  return jobBi(employeeById(c, employeeId).jobKey);
}
