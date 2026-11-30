import { z } from "zod";
import { Id, Timestamp } from "./primitives";

/**
 * The messaging channel (LEDGER 24cw, 24dn). Each person opts in or out
 * of notices on their own phone; HR reads and sets the channel; a demo
 * send records a line in the send log and sends nothing to anyone.
 *
 * Nothing here carries a phone number, a name, an e-mail, a national id
 * or free text. The phone arrives once, in the opt-in body of its owner,
 * is reduced to a one-way hash and is never stored or answered. A send
 * takes only a kind, a month or two dates; the greeting uses a fixed
 * neutral word, never the person's name.
 */
export const MessagingChannelId = z.enum(["demo", "messaging-app"]);

export const MessagingNoticeKind = z.enum(["payslip-ready", "pay-paid",
  "leave-booked", "leave-declined"]);

/** The kinds a demo send may take (a notice, or the test notice). */
export const MessagingSendKind = z.enum(["payslip-ready", "pay-paid",
  "leave-booked", "leave-declined", "test-notice"]);

export const MessagingDeliveryState = z.enum(["queued", "delivered",
  "failed"]);

export const MessagingDeliveryReason = z.enum(["", "demo-unreachable",
  "not-connected"]);

/** The state of the caller's own opt-in. */
export const MessagingOptIn = z.object({
  /** Null when the caller has no employee record. */
  employeeId: Id.nullable(),
  optedIn: z.boolean(),
  /** The demo can reach the number given when opting in. */
  reachable: z.boolean(),
  at: Timestamp.nullable(),
});

const PhoneText = z.string().regex(/^\+?[\d\s-]{8,20}$/);

export const MessagingOptInSet = z.strictObject({
  optIn: z.boolean(),
  /** The caller's own number: needed to opt in, never stored as text. */
  phone: PhoneText.optional(),
}).refine((b) => !b.optIn || b.phone !== undefined,
  { message: "a phone is needed to opt in", path: ["phone"] });
export type MessagingOptInSet = z.infer<typeof MessagingOptInSet>;

const Notices = z.strictObject({
  "payslip-ready": z.boolean().optional(),
  "pay-paid": z.boolean().optional(),
  "leave-booked": z.boolean().optional(),
  "leave-declined": z.boolean().optional(),
});

/** Demo numbers the channel cannot reach, by their last four digits. */
const Unreachable = z.array(z.string().regex(/^\d{4}$/)).max(20);

export const MessagingSettingsPut = z.strictObject({
  /** The version being replaced (0 for the first set). */
  expectedVersion: z.number().int().min(0),
  channel: MessagingChannelId,
  notices: Notices,
  unreachable: Unreachable,
});
export type MessagingSettingsPut = z.infer<typeof MessagingSettingsPut>;

export const MessagingSettings = z.object({
  /** 0 until HR sets the channel; the defaults then apply. */
  version: z.number().int().min(0),
  channel: MessagingChannelId,
  notices: Notices,
  unreachable: Unreachable,
  setBy: Id.nullable(),
  setAt: Timestamp.nullable(),
});

const Month = z.string().regex(/^\d{4}-(?:0[1-9]|1[0-2])$/);
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const MessagingDemoSend = z.strictObject({
  /** Repeating a key returns the first answer and records nothing. */
  key: Id,
  employeeId: Id,
  kind: MessagingSendKind,
  month: Month.optional(),
  from: Day.optional(),
  to: Day.optional(),
});
export type MessagingDemoSend = z.infer<typeof MessagingDemoSend>;

export const MessagingLogEntry = z.object({
  id: Id,
  seq: z.number().int().min(1),
  /** "MSG-0001": the delivery reference. */
  reference: z.string().regex(/^MSG-\d{4,}$/),
  employeeId: Id,
  kind: MessagingSendKind,
  channel: MessagingChannelId,
  /** True: nothing real was reached. */
  simulated: z.boolean(),
  state: MessagingDeliveryState,
  reason: MessagingDeliveryReason,
  sentBy: Id,
  at: Timestamp,
});

export const MessagingLog = z.object({
  items: z.array(MessagingLogEntry),
});
