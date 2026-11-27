import type {
  GradeLevel,
  KpiState,
  PersonGrade,
  PersonKpis,
  ReportsTo,
  RoleProfile,
  StartingGrade,
} from "@payroll/demo-data";

/**
 * Grades, reporting lines, role profiles and KPI status, as the
 * screens read them. Built in grades.ts, which only adapter.ts imports.
 * The band figures in GradeLevel are for HR and the General manager:
 * the screens gate them and show them through <Money>.
 */
export type {
  GradeLevel,
  KpiState,
  PersonGrade,
  PersonKpis,
  ReportsTo,
  RoleProfile,
  StartingGrade,
};

export interface GradesData {
  ladder(): GradeLevel[];
  starting(): StartingGrade[];
  /** null for an id that is not a person on the roster (or ""). */
  of(employeeId: string): PersonGrade | null;
  reportsTo(employeeId: string): ReportsTo | null;
  role(jobKey: string): RoleProfile | null;
  roles(): RoleProfile[];
  /** The role a person holds, or null. */
  roleOf(employeeId: string): RoleProfile | null;
  kpis(employeeId: string): PersonKpis;
}
