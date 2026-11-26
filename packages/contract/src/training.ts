import { z } from "zod";
import { PersonRef } from "./org";
import { Id, IsoDate, listOf, text, Timestamp } from "./primitives";

/**
 * Plan 10 Task 7: courses, company training rules, assignments and
 * certifications. "Mandatory" means a company rule, never law; status
 * words only, no "compliant" claim beyond the status word.
 */
export const TRAINING_NOTE = "Mandatory here means required by your " +
  "company's own rules. The product holds no legal training requirement.";

export const DeliveryMode = z.enum(["in-person", "online", "on-the-job",
  "external"]);
const Status = z.enum(["active", "retired"]);

const CourseFields = {
  title: text(1, 200),
  titleAr: text(1, 200).optional(),
  provider: text(1, 120).optional(),
  deliveryMode: DeliveryMode,
  durationHours: z.number().int().min(0).max(1000).optional(),
  certificateValidityMonths: z.number().int().min(1).max(120).optional(),
};
export const CourseCreate = z.object(CourseFields);
export type CourseCreate = z.infer<typeof CourseCreate>;
export const CourseUpdate = z.object({
  title: CourseFields.title.optional(),
  titleAr: text(1, 200).nullable().optional(),
  provider: text(1, 120).nullable().optional(),
  deliveryMode: DeliveryMode.optional(),
  durationHours: z.number().int().min(0).max(1000).nullable().optional(),
  certificateValidityMonths: z.number().int().min(1).max(120).nullable()
    .optional(),
  status: Status.optional(),
});
export type CourseUpdate = z.infer<typeof CourseUpdate>;

export const Course = z.object({
  id: Id,
  title: z.string(),
  titleAr: z.string().nullable(),
  provider: z.string().nullable(),
  deliveryMode: DeliveryMode,
  durationHours: z.number().int().nullable(),
  certificateValidityMonths: z.number().int().nullable(),
  status: Status,
  createdAt: Timestamp,
});
export type Course = z.infer<typeof Course>;
export const CourseList = listOf(Course);

export const TrainingAudience = z.object({
  allStaff: z.boolean(),
  departmentIds: z.array(Id).max(200),
  jobTitles: z.array(text(1, 120)).max(100),
  employeeIds: z.array(Id).max(1000),
});
export type TrainingAudience = z.infer<typeof TrainingAudience>;

export const TrainingRequirementCreate = z.object({
  courseId: Id,
  audience: TrainingAudience,
  dueWithinDays: z.number().int().min(1).max(365),
  renewEveryMonths: z.number().int().min(1).max(120).optional(),
});
export type TrainingRequirementCreate =
  z.infer<typeof TrainingRequirementCreate>;
export const TrainingRequirementUpdate = z.object({
  audience: TrainingAudience.optional(),
  dueWithinDays: z.number().int().min(1).max(365).optional(),
  renewEveryMonths: z.number().int().min(1).max(120).nullable().optional(),
  status: Status.optional(),
});
export type TrainingRequirementUpdate =
  z.infer<typeof TrainingRequirementUpdate>;
export const TrainingRequirement = z.object({
  id: Id,
  courseId: Id,
  audience: TrainingAudience,
  dueWithinDays: z.number().int(),
  renewEveryMonths: z.number().int().nullable(),
  status: Status,
  createdOn: IsoDate,
  label: z.literal("company rule, not law"),
});
export type TrainingRequirement = z.infer<typeof TrainingRequirement>;
export const TrainingRequirementList = listOf(TrainingRequirement);

export const AssignmentStatus = z.enum(["assigned", "in-progress",
  "completed", "waived", "cancelled"]);
export type AssignmentStatus = z.infer<typeof AssignmentStatus>;

export const TrainingAssignment = z.object({
  id: Id,
  courseId: Id,
  courseTitle: z.string(),
  employee: PersonRef,
  status: AssignmentStatus,
  dueDate: IsoDate.nullable(),
  overdue: z.boolean(),
  completedOn: IsoDate.nullable(),
  selfReported: z.boolean(),
  verifiedBy: Id.nullable(),
  verifiedAt: Timestamp.nullable(),
  assignedBy: Id,
  assignedAt: Timestamp,
  waivedReason: z.string().nullable(),
});
export type TrainingAssignment = z.infer<typeof TrainingAssignment>;
export const TrainingAssignmentList = listOf(TrainingAssignment);

export const TrainingAssignmentsCreate = z.object({
  courseId: Id,
  employeeIds: z.array(Id).min(1).max(200)
    .refine((v) => new Set(v).size === v.length,
      { message: "employee ids must be unique" }),
  dueDate: IsoDate.optional(),
});
export type TrainingAssignmentsCreate =
  z.infer<typeof TrainingAssignmentsCreate>;
export const TrainingAssignmentsResult = z.object({
  created: z.array(TrainingAssignment),
  skipped: z.array(z.object({ employeeId: Id,
    reason: z.literal("open-assignment-exists") })),
});
export const TrainingAssignmentUpdate = z.object({
  status: AssignmentStatus.optional(),
  completedOn: IsoDate.optional(),
  verify: z.literal(true).optional(),
  waivedReason: text(3, 500).optional(),
  dueDate: IsoDate.nullable().optional(),
});
export type TrainingAssignmentUpdate =
  z.infer<typeof TrainingAssignmentUpdate>;
export const AssignmentQuery = z.object({
  employeeId: Id.optional(),
  courseId: Id.optional(),
  status: AssignmentStatus.optional(),
});
