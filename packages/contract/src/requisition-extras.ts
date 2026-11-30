import { z } from "zod";
import { Id, IsoDate, Money, Timestamp } from "./primitives";

/**
 * What a hiring requisition carries beyond its headcount (LEDGER 24cf):
 * the allowance breakdown, the years and nationality asked, the chain
 * that signs it and the job words. Every field is optional on create,
 * so a request written before they existed is unchanged.
 */
export const RequisitionSeat = z.enum(["hr", "finance", "gm"]);
export type RequisitionSeat = z.infer<typeof RequisitionSeat>;

/**
 * The three chains a client may choose. `hr-only` is the one-step
 * preset (HR alone signs it off) and is the default, as the API had a
 * single decision by owner or HR before chains existed.
 */
export const RequisitionChain = z.enum(["hr-only", "hr-gm",
  "hr-finance-gm"]);
export type RequisitionChain = z.infer<typeof RequisitionChain>;

export const REQUISITION_CHAINS: Readonly<Record<RequisitionChain,
  readonly RequisitionSeat[]>> = {
  "hr-only": ["hr"],
  "hr-gm": ["hr", "gm"],
  "hr-finance-gm": ["hr", "finance", "gm"],
};
export const DEFAULT_REQUISITION_CHAIN: RequisitionChain = "hr-only";

/** "any" is "Does not matter"; the list is a pick, never typed text. */
export const NATIONALITY_CODES = ["any", "AE", "GCC", "AR", "IN", "PK",
  "EG", "JO", "LB", "SY", "PH", "BD", "LK", "NP", "GB"] as const;
export const RequisitionNationality = z.enum(NATIONALITY_CODES);

export const RequisitionUrgency = z.enum(["normal", "high", "urgent"]);

export const MAX_REQUISITION_YEARS = 40;
export const MAX_REQUISITION_NOTE = 300;

/** The allowance breakdown, each part a `Money` string in dirhams. */
export const RequisitionPackage = z.object({
  basic: Money,
  housing: Money,
  transport: Money,
  other: Money,
}).refine((p) => p.basic !== "0.00", { path: ["basic"],
  message: "Basic must be more than zero" });
export type RequisitionPackage = z.infer<typeof RequisitionPackage>;

const Lines = z.array(z.string().trim().min(1).max(200)).max(20);

export const RequisitionExtras = z.object({
  reasonKind: z.enum(["new", "replacement"]).optional(),
  replacesName: z.string().trim().min(1).max(120).optional(),
  startDate: IsoDate.optional(),
  urgency: RequisitionUrgency.optional(),
  timeToFillDays: z.number().int().min(1).max(365).optional(),
  grade: z.number().int().min(1).max(50).optional(),
  jobDescription: z.string().max(4000).optional(),
  mustHave: Lines.optional(),
  niceToHave: Lines.optional(),
  templateId: z.string().regex(/^[a-z][a-z0-9:-]{0,63}$/).optional(),
  package: RequisitionPackage.optional(),
  yearsMin: z.number().int().min(0).max(MAX_REQUISITION_YEARS).optional(),
  nationality: RequisitionNationality.optional(),
  reasonNote: z.string().max(MAX_REQUISITION_NOTE).optional(),
  chain: RequisitionChain.optional(),
});
export type RequisitionExtras = z.infer<typeof RequisitionExtras>;

/** A replacement names who it replaces. */
export const replacementNamed = (x: { reasonKind?: string | undefined;
  replacesName?: string | undefined }): boolean =>
  x.reasonKind !== "replacement" || x.replacesName !== undefined;

export const RequisitionSign = z.object({
  seat: RequisitionSeat,
  by: Id,
  at: Timestamp,
});
export type RequisitionSign = z.infer<typeof RequisitionSign>;

/** What a read returns of the extras; the package is for owner and hr. */
export const RequisitionExtrasView = z.object({
  reasonKind: z.enum(["new", "replacement"]).nullable(),
  replacesName: z.string().nullable(),
  startDate: IsoDate.nullable(),
  urgency: RequisitionUrgency.nullable(),
  timeToFillDays: z.number().int().nullable(),
  grade: z.number().int().nullable(),
  jobDescription: z.string().nullable(),
  mustHave: z.array(z.string()),
  niceToHave: z.array(z.string()),
  templateId: z.string().nullable(),
  /** `null`: not set, or not visible to you (owner and hr only). */
  package: RequisitionPackage.nullable(),
  yearsMin: z.number().int().nullable(),
  nationality: RequisitionNationality.nullable(),
  reasonNote: z.string().nullable(),
  chain: RequisitionChain,
  signs: z.array(RequisitionSign),
  /** The seat the request waits for; null once decided. */
  waitingFor: RequisitionSeat.nullable(),
});
export type RequisitionExtrasView = z.infer<typeof RequisitionExtrasView>;
