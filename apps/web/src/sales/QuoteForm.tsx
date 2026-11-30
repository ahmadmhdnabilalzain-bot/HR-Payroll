import { navigate } from "../demo/route";
import { useToast } from "../ui/Toast";
import { Page, Tabs } from "./Bits";
import { mayWork } from "./access";
import { DocForm } from "./DocForm";
import type { Sales } from "./useSales";
import { quoteOf } from "./world";
import s from "./sales.module.css";

/** `#/sales/quotes/new` and `.../<id>/edit` (a draft of one's own). */
export function QuoteForm(p: { sal: Sales; id: string }) {
  const { sal } = p;
  const { say } = sal;
  const toast = useToast();
  const q = p.id === "" ? undefined : quoteOf(sal.w, p.id);
  const mine = q !== undefined && q.state === "draft" && q.by === sal.me &&
    sal.state.sales.quotes.some((x) => x.id === q.id);
  if (!mayWork(sal.seat) || (p.id !== "" && !mine)) {
    return <Page title={say("qt.title")}><Tabs at="quotes" say={say} />
      <p className={s.muted}>{say("qt.cannotEdit")}</p></Page>;
  }
  return <DocForm sal={sal} kind="quote"
    title={say(q === undefined ? "qt.addTitle" : "qt.editTitle")}
    initial={{ id: q?.id ?? "", customerId: q?.customerId ?? "",
      date: q?.date ?? sal.today, lines: q === undefined ? []
        : q.lines.map(({ id: _id, ...rest }) => rest) }}
    onSave={(doc) => {
      const id = doc.id === "" ? `quote-${sal.state.sales.next.quote}`
        : doc.id;
      sal.act({ type: "sal-quote-save", doc, by: sal.me, on: sal.today });
      toast.show(say("qt.saved"));
      navigate("sales", "quotes", id);
    }} />;
}
