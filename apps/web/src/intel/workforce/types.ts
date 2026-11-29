/**
 * Shared words of the workforce intelligence modules. Plain data, no
 * React: the pure rules, the state slice and the screens all read it.
 */

export type ModuleId = "intel.whatif" | "intel.emiratisation" |
  "intel.org-merge" | "intel.pay-equity";

export const MODULE_IDS: readonly ModuleId[] = ["intel.whatif",
  "intel.emiratisation", "intel.org-merge", "intel.pay-equity"];

export type Profile = "bank" | "insurer" | "sme";
export type Regime = "CBUAE_SECTOR" | "MOHRE_50";
export type CountingRule = "all-staff" | "skilled-only";

/** What HR enters for the tenant (the settings these modules add). */
export interface IntelSettings {
  sectorProfile: Profile;
  /** Show the regulator's steps for people flagged as authorised. */
  regulatedRolesOn: boolean;
  regime: Regime;
  /** The Emirati share to reach, in basis points; null: not entered. */
  targetBps: number | null;
  /** Where the target comes from, in HR's words; required to count. */
  targetSource: string;
  countingRule: CountingRule;
  /** Work-permit fee per post in fils; null: not found, not entered. */
  permitFeeFils: bigint | null;
  permitFeeSource: string;
}

/** The sector defaults of the demo tenants (a person can change them). */
export const PROFILE_DEFAULTS: Record<Profile, IntelSettings> = {
  bank: { sectorProfile: "bank", regulatedRolesOn: true,
    regime: "CBUAE_SECTOR", targetBps: 4500,
    targetSource: "CBUAE release of 22 April 2026: banking 45% by end " +
      "of 2026 (a sector target, not a quota for one company)",
    countingRule: "all-staff", permitFeeFils: null, permitFeeSource: "" },
  insurer: { sectorProfile: "insurer", regulatedRolesOn: true,
    regime: "CBUAE_SECTOR", targetBps: 3000,
    targetSource: "CBUAE release of 22 April 2026: insurance companies " +
      "30% by end of 2026 (a sector target, not a quota for one company)",
    countingRule: "all-staff", permitFeeFils: null, permitFeeSource: "" },
  sme: { sectorProfile: "sme", regulatedRolesOn: false,
    regime: "MOHRE_50", targetBps: null, targetSource: "",
    countingRule: "skilled-only", permitFeeFils: null,
    permitFeeSource: "" },
};

/** The product's flags per kind of tenant (spec 0.1). */
export const FLAG_DEFAULTS: Record<"demo" | "real",
  Record<ModuleId, boolean>> = {
  demo: { "intel.whatif": true, "intel.emiratisation": true,
    "intel.org-merge": true, "intel.pay-equity": true },
  real: { "intel.whatif": true, "intel.emiratisation": true,
    "intel.org-merge": false, "intel.pay-equity": false },
};
