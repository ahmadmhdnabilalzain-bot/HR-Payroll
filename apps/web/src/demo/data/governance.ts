import {
  auditEvents,
  buildBinder,
  buildFraudFacts,
  fraudFindings,
  latencyGrid,
  sampleLatency,
  siteBoard,
  trailLatency,
  type DemoCompany,
  type LatencyRole,
} from "@payroll/demo-data";
import type { GovernanceData } from "./governance-types";

export {
  BINDER_DISCLAIMER,
  BINDER_REASONS,
  CHECK_NOW_NOTE,
  CLEARANCE_WORD,
  FRAUD_NOTE,
  FRAUD_OUTCOMES,
  FRAUD_TIER_WORD,
  GOV_MODULES,
  GOV_MODULE_IDS,
  GOV_SETTINGS,
  LATENCY_KINDS,
  LATENCY_KIND_WORD,
  LATENCY_NOTE,
  LATENCY_ROLE_WORD,
  LAW_SOURCES,
  OUTSIDE_NOTE,
  REDLINE_NOTE,
  ROUTE_RULE,
  ROUTE_SAMPLES,
  ROUTE_SCENARIO_AWAY,
  SIGN_ROLE_TEXT,
  SITES,
  STEP_CHANNELS,
  STEP_DEMO_NOTE,
  STEP_KIND_WORD,
  TRIGGER_WORD,
  checkerRoleFor,
  codeOfHash,
  demoCode,
  demoStepUpPort,
  effectiveFrom,
  fraudSettings,
  IBAN_SHAPE,
  kindWord,
  cleanIban,
  ibanValid,
  sampleIban,
  maskIbanTail,
  mayDispatch,
  mayEnable,
  mayOpenBinder,
  modulesFor,
  needsStepUp,
  noteProblem,
  outsideApp,
  policyLibrary,
  reasonProblem,
  redline,
  routeStep,
  sectorFrom,
  settingOf,
  settingValue,
  stepSettings,
  suggestSections,
  tenantKindFrom,
  usesWps,
  wpsUnconfirmed,
} from "@payroll/demo-data";

/** Governance data. Imported by adapter.ts; the screens take the rules
 * and words from here too, so this is the one door to the package. */
export function adaptGovernance(c: DemoCompany): GovernanceData {
  const roleOf = (id: string | null): LatencyRole => id === "emp-028"
    ? "hr" : id === "emp-001" ? "gm" : "line-manager";
  let records: ReturnType<typeof sampleLatency> | null = null;
  const all = (): ReturnType<typeof sampleLatency> => {
    records ??= [...trailLatency(c, auditEvents(c), roleOf),
      ...sampleLatency(c)];
    return records;
  };
  return {
    facts: () => buildFraudFacts(c),
    findings: (s) => fraudFindings(buildFraudFacts(c), s),
    currentIban: (id) => c.employees.find((e) => e.id === id)?.iban
      ?.value ?? null,
    board: (siteId, on, warn) => siteBoard(c, siteId, on, warn),
    binder: (input, on) => buildBinder(c, input, on),
    latency: all,
    grid: (by, min) => latencyGrid(all(), by, min, c),
  };
}
