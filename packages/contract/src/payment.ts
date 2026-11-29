import { z } from "zod";
import { Id, Money, Timestamp } from "./primitives";

/**
 * Sending the issued salary file through the company's payment channel
 * (LEDGER 24cb). One send per run, no cancel (LEDGER 24az). Nothing
 * here holds an account number, a name or a credential.
 */

/** The channels a company can choose now (host to host waits for a link). */
export const PaymentChannelChoice = z.enum(["file-download",
  "email-to-branch", "sandbox"]);
export type PaymentChannelChoice = z.infer<typeof PaymentChannelChoice>;

export const PaymentChannelKind = z.enum(["file-download",
  "email-to-branch", "sandbox", "host-to-host"]);

/** The setting `channel` of the module `payments`. */
export const PaymentChannelInput = z.object({
  id: PaymentChannelChoice,
  /** The display name; empty means the screen's default for the id. */
  name: z.string().max(60).optional(),
  /** Sandbox only: the file's line numbers the demo channel returns. */
  rejectLines: z.array(z.number().int().min(1).max(99999)).max(50)
    .optional(),
  /** Sandbox only: the demo says the payer's funds are short. */
  fundsShort: z.boolean().optional(),
}).strict();
export type PaymentChannelInput = z.infer<typeof PaymentChannelInput>;

export const PaymentChannelSetting = z.object({
  /** False: none was set, so the default (a file download) holds. */
  configured: z.boolean(),
  id: PaymentChannelChoice,
  name: z.string(),
  rejectLines: z.array(z.number().int()),
  fundsShort: z.boolean(),
  /** True: nothing real is reached (the demo channel). */
  simulated: z.boolean(),
  /** True: a person moves the file; false: the channel does. */
  referenceTyped: z.boolean(),
  setAt: Timestamp.nullable(),
});
export type PaymentChannelSetting = z.infer<typeof PaymentChannelSetting>;

export const SubmitPaymentInput = z.object({
  /** The reference a person was given (channels where a person sends). */
  reference: z.string().max(80).optional(),
}).strict();
export type SubmitPaymentInput = z.infer<typeof SubmitPaymentInput>;

export const PaymentLineState = z.enum(["pending", "accepted", "paid",
  "rejected"]);

export const PaymentLine = z.object({
  /** The employee record's place in the file, from 1. */
  line: z.number().int().min(1),
  amount: Money,
  state: PaymentLineState,
  /** A code for a rejected line, else empty. */
  reason: z.enum(["", "demo-rule", "channel-said",
    "no-funds"]),
});
export type PaymentLine = z.infer<typeof PaymentLine>;

export const Payment = z.object({
  payRunId: Id,
  fileId: Id,
  fileName: z.string(),
  channel: PaymentChannelKind,
  simulated: z.boolean(),
  reference: z.string(),
  state: z.enum(["recorded", "queued", "accepted"]),
  /** SHA-256 of the file as sent. */
  fileHash: z.string().regex(/^[0-9a-f]{64}$/),
  count: z.number().int().min(0),
  total: Money,
  submittedBy: Id,
  submittedAt: Timestamp,
  /** Present on a status read: every line, in the lifecycle's words. */
  lines: z.array(PaymentLine).optional(),
  /** True when every line is paid or rejected (status read only). */
  final: z.boolean().optional(),
  /**
   * Funds confirmation (status read only). `unknown`: the channel
   * cannot see the payer's account, nothing is assumed. A demo answer
   * is marked by `simulated`.
   */
  funds: z.enum(["unknown", "confirmed", "insufficient"]).optional(),
});
export type Payment = z.infer<typeof Payment>;
