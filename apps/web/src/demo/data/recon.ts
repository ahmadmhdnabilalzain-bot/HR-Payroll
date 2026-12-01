import { sampleReturnedLines } from "@payroll/demo-data/run-seed";
import {
  aedText,
  buildStatement,
  canSignOff,
  CLASS_WORD,
  expectedItems,
  maskIban,
  PERIOD_LABEL,
  RECON_NOTE,
  RECON_PERIODS,
  reconcile,
  RESOLUTION_WORD,
  statementFiles,
  TOLERANCE_RULES,
  type DemoCompany,
} from "@payroll/demo-data";
import { expectedTie } from "@payroll/demo-data/recon-tie";
import type { ReconData } from "./recon-types";

/** The bank reconciliation view over the demo company. */
export function adaptRecon(c: DemoCompany): ReconData {
  const statements = new Map<string, ReturnType<typeof buildStatement>>();
  const expecteds = new Map<string, ReturnType<typeof expectedItems>>();
  const statement: ReconData["statement"] = (p) => {
    const hit = statements.get(p) ?? buildStatement(c, p);
    statements.set(p, hit);
    return hit;
  };
  const expected: ReconData["expected"] = (p) => {
    const hit = expecteds.get(p) ?? expectedItems(c, p);
    expecteds.set(p, hit);
    return hit;
  };
  return {
    periods: RECON_PERIODS,
    label: (p) => PERIOD_LABEL[p],
    files: () => statementFiles(c),
    statement, expected, tie: (p) => expectedTie(c, p),
    returned: (p) => sampleReturnedLines(c, p),
    reconcile: (p, run) => reconcile({ ...run, expected: expected(p),
      statement: statement(p) }),
    canSignOff, classWord: CLASS_WORD, resolutionWord: RESOLUTION_WORD,
    toleranceRules: TOLERANCE_RULES(), maskIban, text: aedText,
    note: RECON_NOTE(),
  };
}
