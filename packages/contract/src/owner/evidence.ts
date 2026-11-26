import { z } from "zod";
import { Id, IsoDate, listOf, Period, text, Timestamp } from "../primitives";

/**
 * Plan 11 Task 9: the evidence locker, the audit-readiness checklist
 * and the inspection pack (F8, F10). Nothing is ever deleted and no
 * retention period is stated (Ruling 20).
 */
export const EvidenceCategory = z.enum(["trade-licence",
  "establishment-card", "mohre-contract", "wps-bank-confirmation",
  "gpssa-receipt", "policy", "inspection-pack", "other"]);
export type EvidenceCategory = z.infer<typeof EvidenceCategory>;

/** A stored file (uploads and generated packs). */
export const EvidenceFile = z.object({
  id: Id,
  name: z.string(),
  mime: z.string(),
  size: z.number().int().min(1),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  uploadedAt: Timestamp,
});

export const EvidenceItem = z.object({
  id: Id,
  category: EvidenceCategory,
  label: text(1, 200),
  period: Period.nullable(),
  employeeId: Id.nullable(),
  file: EvidenceFile,
  supersededBy: Id.nullable(),
  addedBy: Id,
  addedAt: Timestamp,
});
export type EvidenceItem = z.infer<typeof EvidenceItem>;
export const EvidenceList = listOf(EvidenceItem);

export const EvidenceAdd = z.object({
  fileId: Id,
  category: EvidenceCategory.exclude(["inspection-pack"]),
  label: text(1, 200),
  period: Period.optional(),
  employeeId: Id.optional(),
  supersedes: Id.optional(),
});
export type EvidenceAdd = z.infer<typeof EvidenceAdd>;

export const EvidenceQuery = z.object({
  category: EvidenceCategory.optional(),
  employeeId: Id.optional(),
  includeSuperseded: z.literal("true").optional(),
});

export const ReadinessItemId = z.enum(["wps-employer-set",
  "bank-details-complete", "contract-figures-entered", "pay-runs-approved",
  "sif-files-clean", "salary-payments-recorded", "audit-chain-verifies",
  "trade-licence-on-file", "establishment-card-on-file",
  "contracts-on-file", "inspection-pack-recent"]);
export type ReadinessItemId = z.infer<typeof ReadinessItemId>;

export const ReadinessItem = z.object({
  id: ReadinessItemId,
  label: z.string(),
  kind: z.enum(["auto", "manual"]),
  status: z.enum(["done", "open", "not-applicable"]),
  detail: z.string().nullable(),
  evidenceIds: z.array(Id),
  confirmedBy: Id.nullable(),
  confirmedAt: Timestamp.nullable(),
});
export type ReadinessItem = z.infer<typeof ReadinessItem>;

export const READINESS_STATEMENT = "A product checklist for getting " +
  "records ready. It is not a legal list of what an inspector may ask " +
  "for.";

const Count = z.number().int().min(0);
export const ReadinessChecklist = z.object({
  asOf: IsoDate,
  items: z.array(ReadinessItem),
  summary: z.object({ done: Count, open: Count, notApplicable: Count }),
  statement: z.literal(READINESS_STATEMENT),
});
export type ReadinessChecklist = z.infer<typeof ReadinessChecklist>;

export const ReadinessConfirm = z.object({
  evidenceIds: z.array(Id).min(1).max(20),
});
export const ReadinessItemParams = z.object({ itemId: ReadinessItemId });

export const PackPart = z.enum(["contracts", "payslips", "wps", "audit",
  "attendance", "corrections"]);
export type PackPart = z.infer<typeof PackPart>;

export const PackRequest = z.object({
  from: IsoDate,
  to: IsoDate,
  employeeIds: z.array(Id).min(1).max(500).optional(),
  parts: z.array(PackPart).min(1).max(6)
    .refine((p) => new Set(p).size === p.length, "parts repeat"),
});
export type PackRequest = z.infer<typeof PackRequest>;

export const PACK_STATEMENT = "Prepared from this system's records. It " +
  "states no legal conclusion.";

export const InspectionPack = z.object({
  id: Id,
  from: IsoDate,
  to: IsoDate,
  parts: z.array(PackPart),
  employeeCount: Count,
  fileName: z.string(),
  size: z.number().int().min(1),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  kid: z.string().regex(/^[0-9a-f]{16}$/),
  createdBy: Id,
  createdAt: Timestamp,
  evidenceId: Id,
});
export type InspectionPack = z.infer<typeof InspectionPack>;
export const InspectionPackList = listOf(InspectionPack);
