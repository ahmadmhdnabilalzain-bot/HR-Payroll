import { z } from "zod";
import { Id, listOf, Timestamp } from "./primitives";

/**
 * Attendance device punches (biometric, card and kiosk readers). A
 * reader or the gateway in front of it normalises its own lines (see
 * @payroll/time-client/devices) and posts them here. Each new punch
 * waits as `awaiting-match` until HR matches it to a person or
 * declines it; the same device, badge and time is never kept twice.
 */
export const DeviceCode = z.string().regex(/^[A-Z0-9][A-Z0-9-]{1,31}$/);
export const DeviceBadge = z.string().regex(/^[A-Z0-9]{1,20}$/);
export const PunchDirection = z.enum(["in", "out"]);

export const DevicePunchInput = z.object({
  deviceCode: DeviceCode,
  badge: DeviceBadge,
  at: Timestamp,
  direction: PunchDirection.nullable(),
}).strict();
export type DevicePunchInput = z.infer<typeof DevicePunchInput>;

/** At most this many punches in one call (a decision, not a law). */
export const MAX_DEVICE_PUNCHES = 5000;

export const DevicePunchImport = z.object({
  punches: z.array(DevicePunchInput).min(1).max(MAX_DEVICE_PUNCHES),
}).strict();
export type DevicePunchImport = z.infer<typeof DevicePunchImport>;

export const DevicePunchStatus = z.enum(["awaiting-match", "matched",
  "declined"]);
export type DevicePunchStatus = z.infer<typeof DevicePunchStatus>;

export const DevicePunch = z.object({
  id: Id,
  deviceCode: DeviceCode,
  badge: DeviceBadge,
  at: Timestamp,
  direction: PunchDirection.nullable(),
  status: DevicePunchStatus,
  employeeId: Id.nullable(),
  declineReason: z.string().nullable(),
  createdAt: Timestamp,
  decidedAt: Timestamp.nullable(),
});
export type DevicePunch = z.infer<typeof DevicePunch>;
export const DevicePunchList = listOf(DevicePunch);

/** What an import kept: the new punches, and how many were repeats. */
export const DevicePunchImportResult = z.object({
  created: z.number().int().min(0),
  duplicates: z.number().int().min(0),
  items: z.array(DevicePunch),
});
export type DevicePunchImportResult = z.infer<
  typeof DevicePunchImportResult>;

export const DevicePunchQuery = z.object({
  status: DevicePunchStatus.optional(),
});
export type DevicePunchQuery = z.infer<typeof DevicePunchQuery>;

export const DevicePunchMatch = z.object({ employeeId: Id }).strict();
export type DevicePunchMatch = z.infer<typeof DevicePunchMatch>;

export const DevicePunchDecline = z.object({
  reason: z.string().trim().min(1).max(200),
}).strict();
export type DevicePunchDecline = z.infer<typeof DevicePunchDecline>;
