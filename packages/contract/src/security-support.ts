import { z } from "zod";

/**
 * Support access granted by the bank (security review, B1). The
 * vendor's support staff see nothing until IT or HR grants a seat: a
 * time-boxed seat with named scopes. Pay is never a scope: no seat can
 * open a pay route, whatever else it is granted.
 */

export const SUPPORT_SCOPES = ["reports-read", "helpdesk-read",
  "setup-read"] as const;

export const SupportScope = z.enum(SUPPORT_SCOPES);
export type SupportScope = z.infer<typeof SupportScope>;

/** A seat runs at most this many days from its start. */
export const SUPPORT_WINDOW_MAX_DAYS = 30;

export const SupportSeatStatus = z.enum(["scheduled", "active", "expired",
  "revoked"]);
export type SupportSeatStatus = z.infer<typeof SupportSeatStatus>;

const MAX_WINDOW_MS = SUPPORT_WINDOW_MAX_DAYS * 24 * 60 * 60 * 1000;

/**
 * What IT or HR submit to grant a seat. Times carry their UTC offset.
 * The grant names the support person the seat is for: only a request
 * made by that identity (its account email) can use the seat.
 */
export const SupportSeatGrant = z.object({
  scopes: z.array(SupportScope).min(1).max(3),
  supportName: z.string().trim().min(1).max(120),
  supportEmail: z.email().max(254),
  fromIso: z.iso.datetime({ offset: true }),
  toIso: z.iso.datetime({ offset: true }),
  reason: z.string().trim().min(1).max(200),
}).superRefine((g, ctx) => {
  const fromMs = Date.parse(g.fromIso);
  const toMs = Date.parse(g.toIso);
  if (!(toMs > fromMs)) {
    ctx.addIssue({ code: "custom", path: ["toIso"],
      message: "The end must be after the start." });
  } else if (toMs - fromMs > MAX_WINDOW_MS) {
    ctx.addIssue({ code: "custom", path: ["toIso"],
      message: `A seat runs at most ${SUPPORT_WINDOW_MAX_DAYS} days.` });
  }
  if (new Set(g.scopes).size !== g.scopes.length) {
    ctx.addIssue({ code: "custom", path: ["scopes"],
      message: "A scope is listed once." });
  }
});
export type SupportSeatGrant = z.infer<typeof SupportSeatGrant>;

/** A granted seat. `status` is a snapshot: read it through statusOf. */
export const SupportSeat = z.object({
  id: z.string().min(1),
  scopes: z.array(SupportScope).min(1).max(3),
  fromMs: z.number().int(),
  toMs: z.number().int(),
  grantedBy: z.string().min(1),
  supportName: z.string().min(1),
  supportEmail: z.string().min(1),
  revokedAt: z.number().int().nullable(),
  status: SupportSeatStatus,
});
export type SupportSeat = z.infer<typeof SupportSeat>;

/** Why a route was opened or refused. The screen words it, per locale. */
export const SupportDecisionCode = z.enum(["OPENED", "PAY_NEVER",
  "NO_SEAT", "REVOKED", "EXPIRED", "NOT_STARTED", "SCOPE_NOT_GRANTED",
  "ROUTE_NOT_OPEN", "NOT_HOLDER"]);
export type SupportDecisionCode = z.infer<typeof SupportDecisionCode>;

/** One attempt by support to open a route: kept whether it opened or not. */
export const SupportAccessLogEntry = z.object({
  at: z.number().int(),
  seatId: z.string().min(1),
  scope: SupportScope,
  route: z.string().min(1),
  outcome: z.enum(["opened", "refused"]),
  reason: SupportDecisionCode,
});
export type SupportAccessLogEntry = z.infer<typeof SupportAccessLogEntry>;
