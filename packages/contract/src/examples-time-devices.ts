/**
 * Device punch examples. Fixture codes only ("NG-HQ-01" is a code of
 * the fictional Northgate FacePoint family); arbitrary times.
 */
const id = (n: number) =>
  `00000000-0000-4000-8000-d${String(n).padStart(11, "0")}`;

const input = { deviceCode: "NG-HQ-01", badge: "0017",
  at: "2026-10-27T03:45:12.000Z", direction: "in" };
const punch = { id: id(1), ...input, status: "awaiting-match",
  employeeId: null, declineReason: null,
  createdAt: "2026-10-27T04:00:00.000Z", decidedAt: null };

export const DEVICE_EXAMPLES: Readonly<Record<string, unknown>> = {
  DevicePunchInput: input,
  DevicePunchImport: { punches: [input] },
  DevicePunch: punch,
  DevicePunchList: { items: [punch] },
  DevicePunchImportResult: { created: 1, duplicates: 0, items: [punch] },
  DevicePunchMatch: { employeeId: id(2) },
  DevicePunchDecline: { reason: "Test punch from the installer" },
};
