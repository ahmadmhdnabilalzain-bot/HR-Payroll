import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { RuleParam, RulePack } from "./types";

const conv = (value: string | number): RuleParam => ({ value,
  status: "convention", source: sourceOf("ENGINE_CONVENTION") });

/**
 * Segregation of duties and access review. All of it is an internal
 * control design choice, not law: each company may tighten or relax it.
 *
 * A rule keeps two duties apart. Duty ids are MubinFlow permission ids
 * (demo-data ACCESS_PERMISSIONS). `exempt` lists role ids that may hold
 * both (comma separated, empty for none). `action` is WARN (needs a
 * written reason) or BLOCK (needs a system administrator and a reason).
 */
const SOD: Record<string, RuleParam> = {
  sodRuleIds: conv("pay-run,salary-pay,access-pay,file-approve"),
  "sod.pay-run.left": conv("pay.prepare"),
  "sod.pay-run.right": conv("pay.approve"),
  "sod.pay-run.action": conv("BLOCK"),
  "sod.pay-run.exempt": conv(""),
  "sod.salary-pay.left": conv("people.salary-view"),
  "sod.salary-pay.right": conv("pay.approve"),
  "sod.salary-pay.action": conv("WARN"),
  "sod.salary-pay.exempt": conv("general-manager"),
  "sod.access-pay.left": conv("access.manage"),
  "sod.access-pay.right": conv("pay.approve"),
  "sod.access-pay.action": conv("WARN"),
  "sod.access-pay.exempt": conv("general-manager"),
  "sod.file-approve.left": conv("pay.export-sif"),
  "sod.file-approve.right": conv("pay.approve"),
  "sod.file-approve.action": conv("BLOCK"),
  "sod.file-approve.exempt": conv(""),
  // Shortest reason that can name the control covering a conflict.
  sodMinReasonLength: conv(10),
};

const REVIEW: Record<string, RuleParam> = {
  // Days reviewers get to sign off.
  reviewDays: conv(21),
  // A review runs every 1, 3, 6 or 12 months.
  reviewEveryMonths: conv(3),
  // No sign-in for this many days marks an account stale.
  staleSignInDays: conv(90),
  // Open items are reminded again after this many days.
  reminderEveryDays: conv(7),
  // Longest temporary (auditor) access, an audit fieldwork season.
  maxAuditorDays: conv(180),
  // Permissions an auditor role may hold besides ids ending ".view".
  readOnlyPermissions: conv("self.view-own"),
};

export const CONTROLS_PACK: RulePack = deepFreeze({
  id: "controls-defaults",
  version: "2026-11-30",
  effectiveFrom: "2026-01-01",
  effectiveTo: null,
  params: { ...SOD, ...REVIEW },
});

export const CONTROLS_PACKS: readonly RulePack[] =
  deepFreeze([CONTROLS_PACK]);
