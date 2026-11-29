import { Suspense } from "react";
import { useDemo } from "../demo/state";
import { Outside } from "../shell/Outside";
import { Loading } from "../ui/templates";
import type { ViewProps } from "../kernel/ui";
import { AccountPage, ChartPage } from "./ChartPage";
import { ExpenseMapPage } from "./ExpenseMapPage";
import { JournalPage } from "./JournalPage";
import { JournalsPage } from "./JournalsPage";
import { MatrixPage } from "./MatrixPage";
import { NewJournal } from "./NewJournal";
import { PeriodsPage } from "./PeriodsPage";
import { TrialPage } from "./TrialPage";
import { useSay } from "./words";

/** Pay figures are HR's and the General manager's; the IT manager and
 * everyone else are outside the view (the route guard says it first). */
export const maySee = (role: string): boolean =>
  role === "hr" || role === "gm";

function Routed(p: { rest: string[] }) {
  const [page, id] = p.rest;
  switch (page) {
    case "accounts":
      return id === undefined ? <ChartPage /> : <AccountPage code={id} />;
    case "trial": return <TrialPage />;
    case "matrix": return <MatrixPage />;
    case "periods": return <PeriodsPage />;
    case "expense-map": return <ExpenseMapPage />;
    default:
      return id === "new" ? <NewJournal />
        : id === undefined ? <JournalsPage /> : <JournalPage id={id} />;
  }
}

/** `#/ledger/...`: journals, accounts, the trial balance, the posting
 * matrix and the periods. */
export function LedgerView(p: ViewProps) {
  const { state } = useDemo();
  const say = useSay();
  if (!maySee(state.role)) return <Outside />;
  return (
    <Suspense fallback={<Loading label={say("loading")} page />}>
      <Routed rest={p.rest} />
    </Suspense>
  );
}
