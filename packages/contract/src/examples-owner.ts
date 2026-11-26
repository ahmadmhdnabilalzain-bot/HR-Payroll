import { IDS } from "./examples-people";
import { GATE_STATEMENT } from "./owner/gate";

/** Plan 11 example ids. */
const X = (n: string) => `00000000-0000-4000-8000-0000000011${n}`;
export const OWNER_IDS = {
  contractSalary: X("01"),
} as const;
const AT = "2026-11-26T08:00:00Z";
const FP = "a".repeat(64);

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
};
