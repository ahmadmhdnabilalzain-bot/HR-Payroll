import { z } from "zod";
import { Id, IsoDate } from "./primitives";

/** What every member may see of a colleague (Ruling 24). */
export const PersonRef = z.object({ employeeId: Id, name: z.string() });
export type PersonRef = z.infer<typeof PersonRef>;

/** The org chart projection of one active employee; never salary. */
export const OrgNode = z.object({
  employeeId: Id,
  fullName: z.string(),
  fullNameAr: z.string().nullable(),
  jobTitle: z.string(),
  departmentId: Id.nullable(),
  departmentName: z.string().nullable(),
  managerId: Id.nullable(),
  directReportCount: z.number().int().min(0),
  depth: z.number().int().min(0),
}).strict();
export type OrgNode = z.infer<typeof OrgNode>;

export const BrokenLink = z.object({
  employeeId: Id,
  managerId: Id,
  reason: z.enum(["manager-left", "manager-missing", "cycle"]),
});
export type BrokenLink = z.infer<typeof BrokenLink>;

export const OrgChart = z.object({
  asOf: IsoDate,
  roots: z.array(Id),
  nodes: z.array(OrgNode),
  brokenLinks: z.array(BrokenLink),
});
export type OrgChart = z.infer<typeof OrgChart>;

export const OrgChartQuery = z.object({ rootId: Id.optional() });
