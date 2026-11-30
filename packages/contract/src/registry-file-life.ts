import type { z } from "zod";
import { FileLife } from "./file-life";

/** The file lifecycle's named schemas (spec 10.1). */
export const FILE_LIFE_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  FileLife,
};
