import { z } from "zod";
import { listOf, Money, Period, Timestamp } from "../primitives";

/**
 * Plan 11 Task 6: verifiable payslips (F9). A verification code, not
 * an electronic signature (Ruling 9).
 */
export const VERIFY_STATEMENT = "This code shows that this payslip was " +
  "issued through this system for this company and has not been " +
  "changed since. It is not an electronic signature and does not show " +
  "that the pay is lawful.";

export const VerifyRequest = z.object({ token: z.string().min(1).max(400) });
export type VerifyRequest = z.infer<typeof VerifyRequest>;

const Issued = z.object({
  companyName: z.string(),
  employeeName: z.string(),
  period: Period,
  gross: Money,
  net: Money,
  issuedAt: Timestamp,
  statement: z.literal(VERIFY_STATEMENT),
});

/** Every failure cause gives the same `not-genuine` body. */
export const VerifyResult = z.discriminatedUnion("status", [
  Issued.extend({ status: z.literal("genuine") }),
  Issued.extend({ status: z.literal("superseded") }),
  z.object({ status: z.literal("revoked"),
    statement: z.literal(VERIFY_STATEMENT) }),
  z.object({ status: z.literal("not-genuine") }),
]);
export type VerifyResult = z.infer<typeof VerifyResult>;

export const Kid = z.string().regex(/^[0-9a-f]{16}$/);

export const VerificationKey = z.object({
  kid: Kid,
  status: z.enum(["active", "retired", "revoked"]),
  createdAt: Timestamp,
  publicKeyPem: z.string(),
});
export type VerificationKey = z.infer<typeof VerificationKey>;
export const VerificationKeyList = listOf(VerificationKey);

export const KidParams = z.object({ kid: Kid });
