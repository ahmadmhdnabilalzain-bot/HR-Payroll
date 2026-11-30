import { useGranted } from "../nav/useGranted";
import { Suspense, type ReactNode } from "react";
import { useDemo } from "../demo/state";
import { NotOn } from "../tenant/NotOn";
import { enabled, moduleTitle } from "../tenant/modules";
import { canOpenPayArea } from "./derive";
import { CorrectionRecord, Corrections } from "./Corrections";
import { ExpenseRecord, Expenses } from "./Expenses";
import { FineRecord, Fines } from "./Fines";
import { Recon } from "../recon/Recon";
import { Gate } from "./gate/Gate";
import { GmList } from "./GmList";
import { BonusRecord, BonusRuns } from "./variable/Bonus";
import { CommissionRecord, CommissionStatements } from "./variable/Commission";
import { Deductions, OffCycle } from "./Ledger";
import { LoanRecord, Loans } from "./Loans";
import { Loading, Outside } from "./parts";
import { PayMore } from "./more";
import { PastRuns, RunRecord } from "./PastRuns";
import { RevisionRecord, Revisions } from "./Revisions";
import { PayElements, PayGroups } from "./Rules";
import { SettlementRecord, Settlements } from "./Settlements";

/**
 * WP6's screens, routed under the pay run (`#/pay-run/<area>/<id>`,
 * the hash id stays `pay-run`). The pay run's own steps keep their
 * paths; PayRun.tsx hands any other first segment here.
 */
export const PAY_AREAS = ["loans", "revisions", "corrections",
  "settlements", "runs", "fines", "groups", "elements", "deductions",
  "off-cycle", "expenses", "more", "gate", "bonus", "commission",
  "recon", "gm"] as const;
export type PayAreaId = (typeof PAY_AREAS)[number];

export const isPayArea = (x: string | undefined): x is PayAreaId =>
  PAY_AREAS.some((a) => a === x);

function screen(area: PayAreaId, id: string | undefined,
  rest: string[]): ReactNode {
  switch (area) {
    case "loans": return id === undefined ? <Loans /> : <LoanRecord id={id} />;
    case "revisions": return id === undefined ? <Revisions />
      : <RevisionRecord id={id} />;
    case "corrections": return id === undefined ? <Corrections />
      : <CorrectionRecord id={id} />;
    case "settlements": return id === undefined ? <Settlements />
      : <SettlementRecord id={id} />;
    case "runs": return id === undefined ? <PastRuns />
      : <RunRecord id={id} />;
    case "fines": return id === undefined ? <Fines /> : <FineRecord id={id} />;
    case "groups": return <PayGroups />;
    case "elements": return <PayElements />;
    case "deductions": return <Deductions />;
    case "off-cycle": return <OffCycle />;
    case "more": return <PayMore rest={rest} />;
    case "expenses": return id === undefined ? <Expenses />
      : <ExpenseRecord id={id} />;
    case "bonus": return id === undefined ? <BonusRuns />
      : <BonusRecord id={id} />;
    case "commission": return !enabled("sales-commission")
      ? <NotOn title={moduleTitle("sales-commission")} />
      : id === undefined ? <CommissionStatements />
        : <CommissionRecord id={id} />;
    case "gm": return <GmList />;
    case "recon": return <Recon rest={rest} />;
    case "gate": return <Gate rest={["gate", id ?? ""]} />;
  }
}

export function PayArea(p: { rest: string[] }) {
  const { state } = useDemo();
  const [area, id] = p.rest;
  const granted = useGranted();
  if (!isPayArea(area)) return null;
  return (
    canOpenPayArea(state.role, area) || granted ? (
      <Suspense fallback={<Loading />}>{screen(area, id, p.rest)}</Suspense>
    ) : <Outside />
  );
}
