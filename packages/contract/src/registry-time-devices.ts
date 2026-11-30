import type { z } from "zod";
import * as devices from "./time-devices";

/** The device punch schemas (OpenAPI components and EXAMPLES keys). */
export const DEVICE_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  DevicePunchInput: devices.DevicePunchInput,
  DevicePunchImport: devices.DevicePunchImport,
  DevicePunch: devices.DevicePunch,
  DevicePunchList: devices.DevicePunchList,
  DevicePunchImportResult: devices.DevicePunchImportResult,
  DevicePunchMatch: devices.DevicePunchMatch,
  DevicePunchDecline: devices.DevicePunchDecline,
};
