import { z } from "zod";
import { Id, Timestamp } from "./primitives";

/**
 * The company's ordered sign-off chain for a pay run (LEDGER 24bg,
 * spec section 10). A step names who signs, never a person: HR
 * prepares (the person who makes the run), a finance step needs the
 * finance `approve` grant, an owner step needs the owner role. Each
 * step is a different person from every step before it, and the last
 * step needs a recent MFA code. A company with no configured chain
 * keeps the two-step behaviour (HR creates, a different owner approves).
 */
export const ChainWho = z.enum(["hr", "finance", "owner"]);
export type ChainWho = z.infer<typeof ChainWho>;

export const ChainStep = z.object({
  who: ChainWho,
  /** The step needs a recent MFA code (always true for the last). */
  mfaStepUp: z.boolean(),
}).strict();
export type ChainStep = z.infer<typeof ChainStep>;

export const PayRunChainInput = z.object({
  steps: z.array(ChainStep).min(2).max(5),
}).strict();
export type PayRunChainInput = z.infer<typeof PayRunChainInput>;

export const PayRunChain = z.object({
  /** False: none was set, so the two-step behaviour holds. */
  configured: z.boolean(),
  /** 0 when not configured; the steps are then the suggested default. */
  version: z.number().int().min(0),
  steps: z.array(ChainStep),
  setBy: Id.nullable(),
  setAt: Timestamp.nullable(),
});
export type PayRunChain = z.infer<typeof PayRunChain>;

/** HR prepares, Finance checks, the General Manager signs last. */
export const DEFAULT_PAY_RUN_CHAIN: readonly ChainStep[] = [
  { who: "hr", mfaStepUp: false },
  { who: "finance", mfaStepUp: false },
  { who: "owner", mfaStepUp: true },
];

/** The chain a run started under, with who has signed which step. */
export const PayRunApprovalChain = z.object({
  version: z.number().int().min(1),
  steps: z.array(z.object({
    position: z.number().int().min(1),
    who: ChainWho,
    mfaStepUp: z.boolean(),
    signedBy: Id.nullable(),
    signedAt: Timestamp.nullable(),
  })),
  /** The next position to sign, or null when every step has signed. */
  next: z.number().int().min(1).nullable(),
});
export type PayRunApprovalChain = z.infer<typeof PayRunApprovalChain>;
