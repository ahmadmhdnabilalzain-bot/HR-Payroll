import { Suspense } from "react";
import { useDemo } from "../demo/state";
import { grantsOpen, type GrantId } from "../nav/seats";
import { Outside } from "../shell/Outside";
import { Loading } from "../ui/templates";
import { FeedPage } from "../bankfeed/FeedPage";
import { ExportPage } from "../gexport/ExportPage";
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

/** Pay figures are HR's and the General manager's, and the finance
 * seats' once their grant lists the ledger (nav/seats.ts, 24bf); the IT
 * manager and everyone else are outside the view (the route guard says
 * it first). */
export const maySee = (s: { role: string; readOnly: boolean;
  seatGrants: readonly GrantId[] }): boolean => !s.readOnly &&
  (s.role === "hr" || s.role === "gm" ||
    grantsOpen(s.seatGrants, "ledger.journals"));

function Routed(p: { rest: string[] }) {
  const [page, id] = p.rest;
  switch (page) {
    case "accounts":
      return id === undefined ? <ChartPage /> : <AccountPage code={id} />;
    case "trial": return <TrialPage />;
    case "matrix": return <MatrixPage />;
    case "periods": return <PeriodsPage />;
    case "export": return <ExportPage />;
    case "feed": return <FeedPage />;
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
  if (!maySee(state)) return <Outside />;
  return (
    <Suspense fallback={<Loading label={say("loading")} page />}>
      <Routed rest={p.rest} />
    </Suspense>
  );
}
