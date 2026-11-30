import { fils, statementsSupplier } from "@payroll/engine";
import { sumExplain } from "../../components/explain/sum";
import { money } from "../../components/explain/types";
import { hrefOf } from "../../demo/route";
import { formatDate, formatMonth } from "../../i18n/format";
import { world } from "../../payables/world";
import { Money } from "../../ui/Money";
import { ReportPage, type Cell } from "../../ui/templates";
import { PeriodControls } from "./Controls";
import { supplierDocs } from "./data";
import { Recorded } from "./Recorded";
import { useStatementsData } from "./useStatements";
import { useSay, type WordKey } from "./words";

const blank = (v: bigint): Cell => v === 0n ? "" : { fils: fils(v) };

/** A supplier for a month, from payables: bills, credit notes and
 * payments, with what is owed after each. */
export function SupplierPage(p: { id: string }) {
  const d = useStatementsData();
  const say = useSay();
  const { ctx } = d;
  const sup = world(d.books.api.s.payables).suppliers
    .find((x) => x.id === p.id);
  const month = formatMonth(d.period, ctx.lang);
  const back = [{ label: say("crumb"),
    href: hrefOf("books", "statements") }];
  if (sup === undefined) {
    return (
      <ReportPage title={say("crumb")} period={say("prepared", { month })}
        crumbs={back} csvName="statements-supplier.csv"
        columns={[{ label: say("col.account") }]} rows={[]}
        note={say("sup.unknown")} />);
  }
  const name = ctx.lang === "ar" ? sup.nameAr : sup.name;
  const st = statementsSupplier(supplierDocs(d.books.api.s.payables,
    d.books.log, p.id),
    d.period);
  const why = sumExplain({ id: `books-statements:supplier:${d.period}:${p.id}`,
    title: say("sup.closing"), subject: name, summary: say("sup.note"),
    resultLabel: say("sup.closing"),
    parts: [{ text: say("sup.opening"), value: money(fils(st.opening)) },
      ...st.lines.map((l) => ({ text: `${say(`kind.${l.kind}` as WordKey)} ` +
        l.ref, value: money(fils(l.amount)),
        ...(l.kind === "bill" ? {} : { less: true }) }))],
    scope: say("ex.scope"), notComputed: [say("ex.notComputed")] });
  const rows: Cell[][] = [
    ["", "", say("sup.opening"), "", "", { fils: fils(st.opening) }],
    ...st.lines.map((l): Cell[] => [formatDate(l.date, ctx.lang), l.ref,
      say(`kind.${l.kind}` as WordKey), blank(l.charge), blank(l.relief),
      { fils: fils(l.running) }])];
  return (
    <Recorded onOutput={(o) => d.record("supplier", o, p.id)}>
      <ReportPage title={say("sup.title", { name })}
        period={say("prepared", { month })} crumbs={back}
        meta={<PeriodControls d={d} compare={false} />}
        figure={{ label: say("sup.closing"), explanation: why,
          value: <Money value={fils(st.closing)} size="lg"
            tween={false} /> }}
        columns={[{ label: say("col.date") }, { label: say("col.ref") },
          { label: say("col.kind") },
          { label: say("col.billed"), end: true, money: true },
          { label: say("col.settled"), end: true, money: true },
          { label: say("col.owed"), end: true, money: true }]}
        rows={rows}
        total={["", "", say("sup.closing"), blank(st.billed),
          blank(st.settled), { fils: fils(st.closing) }]}
        note={st.lines.length === 0 ? say("sup.none", { month })
          : say("sup.note")}
        csvName={`statements-supplier-${p.id}-${d.period}.csv`} />
    </Recorded>
  );
}
