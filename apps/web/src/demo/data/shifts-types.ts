import type {
  Allocation,
  AutoPlan,
  BranchDef,
  BranchPay,
  Ctx,
  CoverageRule,
  CoverCell,
  DemoEmployee,
  Edit,
  ExtraPay,
  FileRow,
  Gap,
  LeaveSpan,
  MonthChange,
  PatternAssignment,
  PatternDef,
  Person,
  Placement,
  Ramadan,
  RosterRow,
  RoleKey,
  ShiftCell,
  ShiftDef,
  ShiftSettings,
  ShiftWarning,
  Suggestion,
  RuledOut,
  Target,
  TieOut,
  ClaimSeed,
  LoanSeed,
  OpenShiftSeed,
  SwapSeed,
} from "@payroll/demo-data";
import type { Fils } from "@payroll/engine";

export type {
  Allocation, AutoPlan, BranchDef, BranchPay, ClaimSeed, Ctx,
  CoverageRule, CoverCell, Edit, ExtraPay, FileRow, Gap, LeaveSpan,
  LoanSeed, MonthChange, OpenShiftSeed, PatternAssignment, PatternDef,
  Person, Placement, Ramadan, RoleKey, RosterRow, RuledOut, ShiftCell,
  ShiftDef, ShiftSettings, ShiftWarning, Suggestion, SwapSeed, Target,
  TieOut,
};

/**
 * What the Shifts screens read: the fictional bank's branches, people,
 * coverage rules and seeds, plus the pure functions of
 * `@payroll/demo-data` (shifts-*.ts), so no screen imports the package
 * (the adapter is the only door). Spec:
 * docs/specs/2026-11-29-shifts-branches.md.
 */
export interface ShiftsData {
  asOf: string;
  from: string;
  weeks: number;
  /** Mondays up to and including this one are published at the start. */
  publishedUntil: string;
  branches: readonly BranchDef[];
  branch(id: string): BranchDef;
  people: readonly Person[];
  employees: ReadonlyMap<string, DemoEmployee>;
  rules: readonly CoverageRule[];
  roleWord: Readonly<Record<RoleKey, string>>;
  shifts: readonly ShiftDef[];
  patterns: readonly PatternDef[];
  leave: readonly LeaveSpan[];
  seed: {
    assignments: readonly PatternAssignment[];
    away: readonly { employeeId: string; date: string; note: string }[];
    open: readonly OpenShiftSeed[];
    claims: readonly ClaimSeed[];
    swaps: readonly SwapSeed[];
    loans: readonly LoanSeed[];
  };
  holidayOn(date: string): string | null;
  isWorkDay(date: string): boolean;
  defaultSettings(): ShiftSettings;
  /** Roster, checks, coverage and cost: the package's pure functions. */
  lib: {
    build(i: { assignments: readonly PatternAssignment[];
      ramadan: Ramadan | null; edits: Readonly<Record<string, Edit>>;
      unavailable: ReadonlySet<string> }): RosterRow[];
    grid(rows: readonly RosterRow[], dates: readonly string[]): CoverCell[];
    gaps(grid: readonly CoverCell[], over?: boolean): Gap[];
    gapWords(g: Gap, over?: boolean): string;
    suggest(c: Ctx, g: Gap, limit?: number):
      { options: Suggestion[]; ruledOut: RuledOut[] };
    auto(c: Ctx, dates: string[], branchId: string): AutoPlan;
    placement(c: Ctx, id: string, date: string, e: Edit): Placement;
    checkPerson(p: Person, cells: ShiftCell[],
      away: ReadonlySet<string>, s: ShiftSettings): ShiftWarning[];
    extraPay(id: string, cells: ShiftCell[]): ExtraPay;
    hours(def: ShiftDef, ramadan: boolean, date: string): string;
    netMinutes(def: ShiftDef, ramadan: boolean, date: string): number;
    hoursOf(m: number): string;
    dayWord(iso: string): string;
    hourWord(m: number): string;
    mondayOf(iso: string): string;
    dow(iso: string): number;
    datesOf(from: string, weeks: number): string[];
  };
  pay: {
    branches(): BranchPay[];
    tie(): TieOut[];
    file(): FileRow[];
    change(): MonthChange[];
    allocate(loans: readonly LoanSeed[]): Allocation[];
    budgetOf(gross: Fils): Fils;
    loanDays(l: { from: string; to: string }): number;
  };
}
