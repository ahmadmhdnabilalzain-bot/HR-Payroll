import { IDS } from "./examples-people";
import { GATE_STATEMENT } from "./owner/gate";
import { REPLAY_STATEMENT } from "./owner/replay";

/** Plan 11 example ids. */
const X = (n: string) => `00000000-0000-4000-8000-0000000011${n}`;
export const OWNER_IDS = {
  contractSalary: X("01"),
} as const;
const AT = "2026-11-26T08:00:00Z";
const FP = "a".repeat(64);

const change = { kind: "raise", bps: 500 };
const replayRow = {
  employeeId: IDS.employee, employeeName: "Example Person",
  status: "replayed", code: null, engineCode: null, paidGross: "9277.77",
  before: { gross: "9277.77", net: "9277.77" },
  after: { gross: "9741.66", net: "9741.66" },
  delta: { gross: "463.89", net: "463.89" }, baselineMatchesPaid: true,
  changedLines: [{ traceId: "pay.basic", before: "7777.77",
    after: "8166.66" }],
  settlement: { status: "none", before: null, after: null, delta: null },
};
const REPLAY_EXAMPLES = {
  ReplayChange: change,
  ReplayRequest: { change },
  ReplayRow: replayRow,
  ReplayResult: { hypothetical: true, label: "HYPOTHETICAL",
    statement: REPLAY_STATEMENT, runId: IDS.payRun,
    period: { year: 2026, month: 3 }, change, param: null,
    rows: [replayRow], totals: { before: "9277.77", after: "9741.66",
      delta: "463.89", replayedCount: 1, notReplayedCount: 0 } },
};

const finding = {
  code: "VARIANCE_EXPLAINED", severity: "info",
  employeeIds: [IDS.employee], causes: ["SALARY_CHANGED"], detail: {},
  fingerprint: FP, acknowledged: null,
};

const contractSalary = {
  id: OWNER_IDS.contractSalary, employeeId: IDS.employee,
  basic: "7777.77", total: "9277.77", effectiveFrom: "2026-01-01",
  source: "mohre-contract", createdBy: IDS.user, createdAt: AT,
};

/** One valid example per Plan 11 schema. */
export const OWNER_EXAMPLES: Readonly<Record<string, unknown>> = {
  GateFinding: finding,
  GateReport: { runId: IDS.payRun, status: "needs-review",
    findings: [finding, { ...finding, code: "CONTRACT_MISMATCH",
      severity: "review", causes: [], detail: { fields: "basic" } }],
    checksNotRun: [], computedAt: AT, statement: GATE_STATEMENT },
  GateAcknowledge: { fingerprint: FP, note: "Checked with HR" },
  ContractSalary: contractSalary,
  ContractSalaryCreate: { basic: "7777.77", total: "9277.77",
    effectiveFrom: "2026-01-01", source: "mohre-contract" },
  ContractSalaryList: { items: [contractSalary] },
  ...REPLAY_EXAMPLES,
};
