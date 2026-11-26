import { z } from "zod";
import { Id, IsoDate, listOf, Period, text, Timestamp } from "../primitives";

/** Plan 11 Task 8: payroll reports, the builder and exports (F6, F7). */
export const DatasetId = z.enum(["payroll-register",
  "payroll-cost-by-department", "payroll-variance", "gratuity-liability",
  "headcount", "audit-log"]);
export type DatasetId = z.infer<typeof DatasetId>;

export const ColumnKind = z.enum(["text", "money", "signed-money", "int",
  "date"]);

export const DatasetInfo = z.object({
  id: DatasetId,
  label: z.string(),
  columns: z.array(z.object({ id: z.string(), label: z.string(),
    kind: ColumnKind })),
  notes: z.array(z.string()),
});
export type DatasetInfo = z.infer<typeof DatasetInfo>;
export const DatasetInfoList = listOf(DatasetInfo);

export const PeriodMode = z.enum(["fixed", "last-closed-month",
  "last-12-closed-months"]);

export const ReportFilters = z.object({
  periodMode: PeriodMode,
  fromPeriod: Period.optional(),
  toPeriod: Period.optional(),
  asOf: IsoDate.optional(),
  departmentIds: z.array(Id).min(1).max(50).optional(),
});
export type ReportFilters = z.infer<typeof ReportFilters>;

export const ReportSpec = z.object({
  dataset: DatasetId,
  columns: z.array(z.string().min(1).max(64)).min(1).max(30)
    .refine((c) => new Set(c).size === c.length, "columns repeat"),
  filters: ReportFilters,
  sort: z.object({ column: z.string(), dir: z.enum(["asc", "desc"]) })
    .optional(),
});
export type ReportSpec = z.infer<typeof ReportSpec>;

export const ReportResult = z.object({
  dataset: DatasetId,
  columns: z.array(z.object({ id: z.string(), label: z.string() })),
  rows: z.array(z.array(z.string().nullable())),
  notes: z.array(z.string()),
  resolved: z.object({ fromPeriod: Period.nullable(),
    toPeriod: Period.nullable(), asOf: IsoDate.nullable() }),
  generatedAt: Timestamp,
});
export type ReportResult = z.infer<typeof ReportResult>;

export const ReportDefinition = z.object({
  id: Id,
  name: text(1, 120),
  spec: ReportSpec,
  status: z.enum(["active", "archived"]),
  createdBy: Id,
  createdAt: Timestamp,
  updatedAt: Timestamp,
});
export type ReportDefinition = z.infer<typeof ReportDefinition>;
export const ReportDefinitionList = listOf(ReportDefinition);
export const ReportDefinitionCreate = z.object({ name: text(1, 120),
  spec: ReportSpec });
export const ReportDefinitionUpdate = z.object({
  name: text(1, 120).optional(), spec: ReportSpec.optional(),
  status: z.enum(["active", "archived"]).optional() });

export const Cadence = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("monthly"), day: z.number().int().min(1)
    .max(28) }),
  z.object({ kind: z.literal("weekly"), weekday: z.number().int().min(1)
    .max(7) }),
]);
export type Cadence = z.infer<typeof Cadence>;

export const ExportFormat = z.enum(["csv", "pdf"]);

export const ReportSchedule = z.object({
  id: Id,
  definitionId: Id,
  cadence: Cadence,
  format: ExportFormat,
  active: z.boolean(),
  nextRunOn: IsoDate,
  pausedReason: z.enum(["creator-not-allowed", "definition-archived"])
    .nullable(),
  createdBy: Id,
  createdAt: Timestamp,
});
export type ReportSchedule = z.infer<typeof ReportSchedule>;
export const ReportScheduleList = listOf(ReportSchedule);
export const ReportScheduleCreate = z.object({ definitionId: Id,
  cadence: Cadence, format: ExportFormat });
export const ReportScheduleUpdate = z.object({ cadence: Cadence.optional(),
  format: ExportFormat.optional(), active: z.boolean().optional() });

export const EXPORT_DELIVERY_NOTE = "Scheduled exports appear in the " +
  "exports list. Email delivery is not built.";

export const ReportExport = z.object({
  id: Id,
  definitionId: Id,
  scheduleId: Id.nullable(),
  format: ExportFormat,
  fileName: z.string(),
  rowCount: z.number().int().min(0),
  createdBy: Id,
  createdAt: Timestamp,
});
export type ReportExport = z.infer<typeof ReportExport>;
export const ReportExportList = z.object({ items: z.array(ReportExport),
  deliveryNote: z.literal(EXPORT_DELIVERY_NOTE) });
export const ReportExportRequest = z.object({ format: ExportFormat });

export const LIABILITY_NOTE = "Estimate: the gratuity each employee " +
  "would get if they left on the date shown, from current basic " +
  "salary. Leave pay, notice pay and other dues are not included. " +
  "Unpaid leave before this system was used is not known.";
