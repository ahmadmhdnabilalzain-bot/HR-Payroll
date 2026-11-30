import { Suspense } from "react";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../kernel/ui";
import { maySee } from "../ledger/LedgerView";
import { Outside } from "../shell/Outside";
import { Loading } from "../ui/templates";
import { ClosePage } from "./close/Page";
import { EinvoicePage } from "./einvoice/Page";
import { IntegrityPage } from "./integrity/Page";
import { PayxPage } from "./payx/Page";
import { RecurringPage } from "./recurring/Page";
import { StatementsPage } from "./statements/Page";

function Routed(p: { rest: string[] }) {
  const [page, ...rest] = p.rest;
  switch (page) {
    case "close": return <ClosePage rest={rest} />;
    case "recurring": return <RecurringPage rest={rest} />;
    case "import": return <EinvoicePage rest={rest} />;
    case "payables": return <PayxPage rest={rest} />;
    case "integrity": return <IntegrityPage rest={rest} />;
    default: return <StatementsPage rest={page === "statements" ? rest
      : []} />;
  }
}

/** `#/books/...`: statements, close, recurring journals, e-invoice
 * import, supplier extras and the integrity check. HR and the General
 * manager, and the finance seats whose grant lists the ledger; the IT
 * manager and everyone else are outside (the route guard says it first). */
export function BooksView(p: ViewProps) {
  const { state } = useDemo();
  if (!maySee(state)) return <Outside />;
  return (
    <Suspense fallback={<Loading label="…" page />}>
      <Routed rest={p.rest} />
    </Suspense>
  );
}
