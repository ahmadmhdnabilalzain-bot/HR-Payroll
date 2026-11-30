import { z } from "zod";
import { PayRunChain, PayRunChainInput } from "./payroll-chain";

/**
 * The sign-off chain per pay group. The server has no pay groups of
 * its own, so a group is an opaque key: lower-case words and digits.
 * A group with no chain of its own uses the company chain (and a
 * company with none keeps the two-step behaviour).
 */
export const PAY_GROUP_SHAPE = /^[a-z0-9][a-z0-9-]{0,39}$/;
export const PayGroupKey = z.string().regex(PAY_GROUP_SHAPE);
export type PayGroupKey = z.infer<typeof PayGroupKey>;

export const PayGroupParams = z.object({ group: PayGroupKey }).strict();

export const PayGroupChainInput = PayRunChainInput;
export type PayGroupChainInput = PayRunChainInput;

export const PayGroupChain = PayRunChain.extend({
  group: PayGroupKey,
  /** True: the group has no chain; these are the company's steps. */
  inherited: z.boolean(),
  /**
   * False today: runs carry no pay group, so no run follows a group's
   * chain; the company chain signs every run.
   */
  appliesToRuns: z.boolean(),
}).strict();
export type PayGroupChain = z.infer<typeof PayGroupChain>;

export const PayGroupChainList = z.object({
  items: z.array(PayGroupChain),
}).strict();
export type PayGroupChainList = z.infer<typeof PayGroupChainList>;

/**
 * The approvals-inbox kinds of a pay run's sign-off steps, one per
 * chain role. They follow the subject-type shape (words and hyphens).
 */
export const PAY_RUN_STEP_KINDS = {
  hr: "pay-run-step-hr",
  finance: "pay-run-step-finance",
  owner: "pay-run-step-owner",
} as const;
export const isPayRunStepKind = (t: string): boolean =>
  (Object.values(PAY_RUN_STEP_KINDS) as string[]).includes(t);
