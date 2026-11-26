import type { TrainingAudience } from "@payroll/contract";

const norm = (s: string) => s.trim().toLowerCase();

/**
 * Who a company training rule covers: everyone, or a listed employee,
 * department or job title (trimmed, case-insensitive). An empty
 * audience covers nobody. Pure.
 */
export function inTrainingAudience(a: TrainingAudience, e: {
  employeeId: string; departmentId: string | null; jobTitle: string })
  : boolean {
  if (a.allStaff) return true;
  if (a.employeeIds.includes(e.employeeId)) return true;
  if (e.departmentId !== null && a.departmentIds.includes(e.departmentId)) {
    return true;
  }
  return a.jobTitles.some((t) => norm(t) === norm(e.jobTitle));
}
