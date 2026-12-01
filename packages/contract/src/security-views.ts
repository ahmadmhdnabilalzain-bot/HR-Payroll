import { z } from "zod";
import { IpAllowListEntry } from "./security-ip";
import { SupportAccessLogEntry, SupportScope, SupportSeat }
  from "./security-support";

/**
 * Response and request shapes for the security routes (routes-security.ts).
 * The write shapes live in the security-* files; these are the views the
 * server returns and the small bodies that the routes add.
 */

/** The sign-in network list as stored for the company. */
export const IpAllowListView = z.object({
  enabled: z.boolean(),
  entries: z.array(IpAllowListEntry),
  version: z.number().int().min(0),
  updatedBy: z.string().nullable(),
  updatedAt: z.string().nullable(),
});
export type IpAllowListView = z.infer<typeof IpAllowListView>;

export const SupportSeatList = z.object({
  seats: z.array(SupportSeat),
});
export type SupportSeatList = z.infer<typeof SupportSeatList>;

export const SupportAccessLogList = z.object({
  entries: z.array(SupportAccessLogEntry),
});
export type SupportAccessLogList = z.infer<typeof SupportAccessLogList>;

/**
 * Check what a seat may open: the seat, the scope it asks under and the
 * route. Every attempt is logged, opened or refused.
 */
export const SupportOpenRequest = z.object({
  scope: SupportScope,
  routeId: z.string().min(1).max(120),
}).strict();
export type SupportOpenRequest = z.infer<typeof SupportOpenRequest>;

export const SupportOpenResponse = z.object({
  allowed: z.boolean(),
  reason: z.string().min(1),
});
export type SupportOpenResponse = z.infer<typeof SupportOpenResponse>;

export const SecuritySeatParams = z.object({
  id: z.string().min(1).max(64),
});
export type SecuritySeatParams = z.infer<typeof SecuritySeatParams>;
