import type { ViewProps } from "../kernel/ui";
import { PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { Checks } from "./Checks";
import { ExportPage } from "./Export";
import { InvoicePage } from "./InvoicePage";
import { Readiness } from "./Readiness";
import { useEinv } from "./useEinv";

/** `#/einvoice/...`: the one view of the module; it guards the seat. */
export function EinvoiceView(p: ViewProps) {
  const api = useEinv();
  const [a, b] = p.rest;
  if (!api.allowed) {
    return <div className={t.page}><PageHead title={api.say("na.title")}
      lede={api.say("na.body")} /></div>;
  }
  if (a === "checks") return <Checks api={api} />;
  if (a === "export") return <ExportPage api={api} />;
  if (a === "invoice" && b !== undefined) {
    return <InvoicePage api={api} id={b} />;
  }
  return <Readiness api={api} />;
}
