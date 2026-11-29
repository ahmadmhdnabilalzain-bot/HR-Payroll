import type { Fils } from "@payroll/engine";
import type {
  AccrualMethod,
  DayCount,
  IpEvent,
  WpsApplies,
} from "../../demo/intel-pay-state";

/**
 * The settings this module adds to the tenant configuration (spec
 * section 10). The registry (tenant-configuration spec 3.6) is not on
 * this branch, so they live here and are read from the demo's log: a
 * change is an entry, an undo takes it off, and the defaults are what
 * a client starts with. `accrualMethod` has NO default: until a person
 * chooses, the liability screen shows the computed entitlement only.
 */
export interface HoldBackRule {
  bps: number;
  /** The commission plan's own clause that says it is earned on payment. */
  clause: string;
  /** When the people on the plan accepted it. */
  acceptedOn: string;
}

export interface IpSettings {
  accrualMethod: AccrualMethod | null;
  actuarialFigure: Fils | null;
  earmarkProposals: boolean;
  wpsApplies: WpsApplies;
  wpsEvidence: string;
  /** Null: no hold-back (the default; the existing statements). */
  holdBack: HoldBackRule | null;
  priceJumpBps: number;
  renewalLeadDays: number;
  perDiemDayCount: DayCount;
}

/**
 * The demo company is a bank. Banks are excluded from the wage
 * protection system by Ministerial Resolution 340 of 2026, Art 4(10)
 * (VERIFIED in the research notes); the demo therefore starts at "no"
 * and the page says so. An insurer starts at "unconfirmed".
 */
export const DEFAULT_SETTINGS: IpSettings = {
  accrualMethod: null, actuarialFigure: null, earmarkProposals: false,
  wpsApplies: "no",
  wpsEvidence: "Bank: excluded under Resolution 340 of 2026, Art 4(10). " +
    "Entered by the sector profile; a person confirms it.",
  holdBack: null, priceJumpBps: 1000, renewalLeadDays: 60,
  perDiemDayCount: "inclusive",
};

export function settingsOf(log: readonly IpEvent[]): IpSettings {
  let out: IpSettings = { ...DEFAULT_SETTINGS };
  for (const e of log) {
    if (e.kind !== "setting") continue;
    const c = e.change;
    switch (c.key) {
      case "accrualMethod": out = { ...out, accrualMethod: c.value }; break;
      case "actuarialFigure": out = { ...out, actuarialFigure: c.value };
        break;
      case "earmarkProposals": out = { ...out, earmarkProposals: c.value };
        break;
      case "wpsApplies": out = { ...out, wpsApplies: c.value,
        wpsEvidence: c.evidence }; break;
      case "holdBack": out = { ...out, holdBack: c.value }; break;
      case "priceJumpBps": out = { ...out, priceJumpBps: c.value }; break;
      case "renewalLeadDays": out = { ...out, renewalLeadDays: c.value };
        break;
      case "perDiemDayCount": out = { ...out, perDiemDayCount: c.value };
        break;
    }
  }
  return out;
}

export const METHOD_WORD: Record<AccrualMethod, string> = {
  "statutory-entitlement": "Statutory entitlement",
  "accrue-from-joining": "Accrue from joining",
  "actuarial-supplied": "Actuarial figure supplied",
};
