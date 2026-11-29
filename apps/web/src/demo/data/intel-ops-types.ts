import type {
  OpsAccessHolder,
  OpsAccessRole,
  OpsBed,
  OpsContractor,
  OpsHoliday,
  OpsIncoming,
  OpsInvoice,
  OpsIssue,
  OpsItemType,
  OpsMeeting,
  OpsPastHire,
  OpsRecognition,
  OpsSite,
  OpsStock,
  OpsUnit,
} from "@payroll/demo-data";

/**
 * The intelligence and operations pack's own datasets (docs/specs/
 * 2026-11-29-intel-ops.md): kept apart from the payroll roster, so
 * nothing here moves a headcount or a headline figure.
 */
export type {
  OpsAccessHolder,
  OpsAccessRole,
  OpsBed,
  OpsContractor,
  OpsHoliday,
  OpsIncoming,
  OpsInvoice,
  OpsIssue,
  OpsItemType,
  OpsMeeting,
  OpsPastHire,
  OpsRecognition,
  OpsSite,
  OpsStock,
  OpsUnit,
};

export interface IntelOpsData {
  asOf: string;
  holidays: readonly OpsHoliday[];
  /** The Ramadan cut in minutes on a date, from the engine's pack. */
  ramadanCut(date: string): number;
  sites: readonly OpsSite[];
  access: readonly OpsAccessHolder[];
  accessRoles: readonly OpsAccessRole[];
  pastHires: readonly OpsPastHire[];
  recognition: readonly OpsRecognition[];
  meetings: readonly OpsMeeting[];
  itemTypes: readonly OpsItemType[];
  stock: readonly OpsStock[];
  issues: readonly OpsIssue[];
  units: readonly OpsUnit[];
  occupancy: Readonly<Record<string, string>>;
  incoming: readonly OpsIncoming[];
  contractors: readonly OpsContractor[];
}
