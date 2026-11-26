import { z } from "zod";
import { PersonRef } from "./org";
import { Id, IsoDate, listOf, text, Timestamp } from "./primitives";

/**
 * Plan 10 Task 3: objectives and KPIs (key results) linked to Plan 8
 * goals. Values are decimal strings, never floats (Ruling 28).
 */
export const Decimal = z.string().regex(/^-?\d{1,12}(\.\d{1,4})?$/);

export const OkrPeriod = z.object({
  year: z.number().int().min(2000).max(2100),
  /** null: the whole year. */
  quarter: z.number().int().min(1).max(4).nullable(),
});
export type OkrPeriod = z.infer<typeof OkrPeriod>;

export const ObjectiveLevel = z.enum(["company", "department",
  "employee"]);
export const OkrStatus = z.enum(["active", "achieved", "dropped"]);
export type OkrStatus = z.infer<typeof OkrStatus>;

export const ObjectiveCreate = z.object({
  title: text(1, 200),
  description: text(0, 2000).optional(),
  level: ObjectiveLevel,
  departmentId: Id.optional(),
  employeeId: Id.optional(),
  ownerEmployeeId: Id.optional(),
  period: OkrPeriod,
  parentId: Id.optional(),
}).refine((b) => (b.level === "department") ===
  (b.departmentId !== undefined), { path: ["departmentId"],
  message: "departmentId is for department objectives only" })
  .refine((b) => b.level === "employee" || b.employeeId === undefined,
    { path: ["employeeId"], message: "employeeId is for employee level" });
export type ObjectiveCreate = z.infer<typeof ObjectiveCreate>;

export const ObjectiveUpdate = z.object({
  title: text(1, 200).optional(),
  description: text(0, 2000).nullable().optional(),
  ownerEmployeeId: Id.nullable().optional(),
  status: OkrStatus.optional(),
});
export type ObjectiveUpdate = z.infer<typeof ObjectiveUpdate>;

export const KpiDirection = z.enum(["increase", "decrease"]);

export const KpiCreate = z.object({
  title: text(1, 200),
  unit: text(1, 20),
  direction: KpiDirection,
  baseline: Decimal,
  target: Decimal,
  ownerEmployeeId: Id.optional(),
  objectiveId: Id.optional(),
  goalId: Id.optional(),
  period: OkrPeriod,
});
export type KpiCreate = z.infer<typeof KpiCreate>;

export const KpiUpdate = z.object({
  title: text(1, 200).optional(),
  target: Decimal.optional(),
  status: OkrStatus.optional(),
  goalId: Id.nullable().optional(),
  objectiveId: Id.nullable().optional(),
});
export type KpiUpdate = z.infer<typeof KpiUpdate>;

export const KpiReadingCreate = z.object({
  value: Decimal,
  asOf: IsoDate,
  note: text(0, 1000).optional(),
  checkInGoal: z.boolean().optional(),
});
export type KpiReadingCreate = z.infer<typeof KpiReadingCreate>;

export const KpiReading = z.object({
  id: Id,
  value: Decimal,
  asOf: IsoDate,
  note: z.string().nullable(),
  authorUserId: Id,
  at: Timestamp,
});

const Progress = z.number().int().min(0).max(100).nullable();

export const KpiSummary = z.object({
  id: Id,
  title: z.string(),
  unit: z.string(),
  direction: KpiDirection,
  baseline: Decimal,
  target: Decimal,
  current: Decimal.nullable(),
  progress: Progress,
  owner: PersonRef,
  objectiveId: Id.nullable(),
  goalId: Id.nullable(),
  period: OkrPeriod,
  status: OkrStatus,
  lastReadingOn: IsoDate.nullable(),
});
export type KpiSummary = z.infer<typeof KpiSummary>;

export const Kpi = KpiSummary.extend({
  /** Newest first. */
  readings: z.array(KpiReading),
  createdBy: Id,
  createdAt: Timestamp,
});
export type Kpi = z.infer<typeof Kpi>;
export const KpiList = listOf(KpiSummary);

export const Objective = z.object({
  id: Id,
  title: z.string(),
  description: z.string().nullable(),
  level: ObjectiveLevel,
  departmentId: Id.nullable(),
  employeeId: Id.nullable(),
  owner: PersonRef.nullable(),
  period: OkrPeriod,
  parentId: Id.nullable(),
  status: OkrStatus,
  progress: Progress,
  keyResults: z.array(KpiSummary),
  createdBy: Id,
  createdAt: Timestamp,
});
export type Objective = z.infer<typeof Objective>;
export const ObjectiveList = listOf(Objective);

const Int = z.coerce.number().int();

export const ObjectiveQuery = z.object({
  level: ObjectiveLevel.optional(),
  departmentId: Id.optional(),
  employeeId: Id.optional(),
  year: Int.optional(),
  quarter: Int.optional(),
});

export const KpiQuery = z.object({
  ownerEmployeeId: Id.optional(),
  objectiveId: Id.optional(),
  goalId: Id.optional(),
  year: Int.optional(),
  status: OkrStatus.optional(),
});
