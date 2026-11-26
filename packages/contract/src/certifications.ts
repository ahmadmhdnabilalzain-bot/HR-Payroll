import { z } from "zod";
import { PersonRef } from "./org";
import { Id, IsoDate, listOf, text, Timestamp } from "./primitives";
import { TRAINING_NOTE } from "./training";

/** Plan 10 Task 7: certifications, expiry alerts and compliance. */
export const CertificationCreate = z.object({
  employeeId: Id.optional(),
  name: text(1, 200),
  issuer: text(1, 120).optional(),
  courseId: Id.optional(),
  certificateNumber: z.string().regex(/^[A-Za-z0-9/ -]{1,40}$/).optional(),
  issuedOn: IsoDate,
  expiresOn: IsoDate.optional(),
}).refine((b) => b.expiresOn === undefined || b.expiresOn >= b.issuedOn,
  { path: ["expiresOn"], message: "expiresOn is before issuedOn" });
export type CertificationCreate = z.infer<typeof CertificationCreate>;

export const CertificationUpdate = z.object({
  status: z.enum(["superseded", "revoked"]).optional(),
  verify: z.literal(true).optional(),
  expiresOn: IsoDate.nullable().optional(),
});
export type CertificationUpdate = z.infer<typeof CertificationUpdate>;

export const ExpiryState = z.enum(["none", "valid", "due-soon", "expired"]);
export type ExpiryState = z.infer<typeof ExpiryState>;

export const Certification = z.object({
  id: Id,
  employee: PersonRef,
  name: z.string(),
  issuer: z.string().nullable(),
  courseId: Id.nullable(),
  certificateNumber: z.string().nullable(),
  issuedOn: IsoDate,
  expiresOn: IsoDate.nullable(),
  expiryDerived: z.boolean(),
  status: z.enum(["active", "superseded", "revoked"]),
  verifiedBy: Id.nullable(),
  verifiedAt: Timestamp.nullable(),
  expiry: ExpiryState,
});
export type Certification = z.infer<typeof Certification>;
export const CertificationList = listOf(Certification);
export const CertificationQuery = z.object({
  employeeId: Id.optional(),
  status: z.enum(["active", "superseded", "revoked"]).optional(),
});

export const CertificationAlert = z.object({
  certificationId: Id,
  employee: PersonRef,
  name: z.string(),
  expiresOn: IsoDate,
  daysLeft: z.number().int(),
  state: z.enum(["due-soon", "expired"]),
});
export const CertificationAlertList = listOf(CertificationAlert);

export const ComplianceStatus = z.enum(["compliant", "due-soon", "expired",
  "pending", "overdue", "waived"]);
export type ComplianceStatus = z.infer<typeof ComplianceStatus>;

export const ComplianceRow = z.object({
  employee: PersonRef,
  departmentId: Id.nullable(),
  jobTitle: z.string(),
  courseId: Id,
  courseTitle: z.string(),
  requirementId: Id,
  status: ComplianceStatus,
  requiredBy: IsoDate,
  completedOn: IsoDate.nullable(),
  validUntil: IsoDate.nullable(),
});
export type ComplianceRow = z.infer<typeof ComplianceRow>;

const Counts = z.record(ComplianceStatus, z.number().int());

export const TrainingCompliance = z.object({
  asOf: IsoDate,
  rows: z.array(ComplianceRow),
  byCourse: z.array(z.object({ courseId: Id, title: z.string(),
    counts: Counts })),
  byJobTitle: z.array(z.object({ jobTitle: z.string(), counts: Counts })),
  note: z.literal(TRAINING_NOTE),
});
export type TrainingCompliance = z.infer<typeof TrainingCompliance>;

export const ComplianceQuery = z.object({
  departmentId: Id.optional(),
  jobTitle: z.string().max(120).optional(),
  courseId: Id.optional(),
});
