import { navigate } from "../demo/route";
import { useToast } from "../ui/Toast";
import { Page, Tabs } from "./Bits";
import { mayWork } from "./access";
import { DocForm } from "./DocForm";
import type { Sales } from "./useSales";
import { invoiceOf } from "./world";
import s from "./sales.module.css";

/** `#/sales/invoices/new` and `.../<id>/edit` (a draft of one's own). */
export function InvoiceForm(p: { sal: Sales; id: string }) {
  const { sal } = p;
  const { say } = sal;
  const toast = useToast();
  const i = p.id === "" ? undefined : invoiceOf(sal.w, p.id);
  const mine = i !== undefined && i.shown === "draft" && i.by === sal.me &&
    sal.state.sales.invoices.some((x) => x.id === i.id);
  if (!mayWork(sal.seat) || (p.id !== "" && !mine)) {
    return <Page title={say("inv.title")}><Tabs at="invoices" say={say} />
      <p className={s.muted}>{say("inv.cannotEdit")}</p></Page>;
  }
  return <DocForm sal={sal} kind="invoice"
    title={say(i === undefined ? "inv.addTitle" : "inv.editTitle")}
    initial={{ id: i?.id ?? "", customerId: i?.customerId ?? "",
      date: i?.date ?? sal.today, lines: i === undefined ? []
        : i.lines.map(({ id: _id, ...rest }) => rest) }}
    onSave={(doc) => {
      const id = doc.id === "" ? `inv-${sal.state.sales.next.invoice}`
        : doc.id;
      sal.act({ type: "sal-inv-save", doc, by: sal.me, on: sal.today });
      toast.show(say("inv.saved"));
      navigate("sales", "invoices", id);
    }} />;
}
