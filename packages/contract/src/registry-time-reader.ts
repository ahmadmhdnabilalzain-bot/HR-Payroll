import type { z } from "zod";
import * as reader from "./time-reader";

/** The reader sync schemas (OpenAPI components and EXAMPLES keys). */
export const READER_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  DeviceRegistryInput: reader.DeviceRegistryInput,
  DeviceRegistryEntry: reader.DeviceRegistryEntry,
  DeviceRegistryList: reader.DeviceRegistryList,
  ReaderSyncRequest: reader.ReaderSyncRequest,
  ReaderSyncLogEntry: reader.ReaderSyncLogEntry,
  ReaderSyncLog: reader.ReaderSyncLog,
  ReaderSyncRun: reader.ReaderSyncRun,
  ReaderHealth: reader.ReaderHealth,
};
