import type { BuilderDataset } from "../types";
import { DEPARTMENTS_DATASET } from "./departments";
import { EXPIRY_DATASET } from "./expiries";
import { BALANCE_DATASET, LEAVE_DATASET } from "./leave";
import { MOVEMENTS_DATASET } from "./movements";
import { OVERTIME_DATASET } from "./overtime";
import { PAYROLL_DATASET } from "./payroll";
import { PEOPLE_DATASET } from "./people";

/** The base datasets of the report builder (owner: builder/datasets). */
export const BASE_DATASETS: readonly BuilderDataset[] = [
  PEOPLE_DATASET, PAYROLL_DATASET, LEAVE_DATASET, BALANCE_DATASET,
  OVERTIME_DATASET, EXPIRY_DATASET, MOVEMENTS_DATASET, DEPARTMENTS_DATASET,
];
