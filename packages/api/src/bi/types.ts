import type { BiColumn, BiDataset } from "@payroll/contract";

export type { BiColumn, BiDataset };
/** Money is already text with two decimals (never a float). */
export type BiCell = string | number | null;
