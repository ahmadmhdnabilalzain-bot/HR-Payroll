import { PageHead } from "../ui/templates";
import { Card } from "../ui/kit";
import { HistoryTable, Amt } from "./Import";
import { historyOf } from "./model";
import type { Hist } from "./useHist";
import s from "./payhist.module.css";

/** `#/payhist/person/<id>`: one person's stored history, by date. */
export function PersonPage(p: { o: Hist; id: string }) {
  const { o } = p;
  const e = o.company.employees.find((x) => x.id === p.id);
  if (e === undefined) {
    return (
      <div className={s.wrap}>
        <PageHead title={o.say("person.notFound")} />
        <p><a href="#/payhist">{o.say("person.back")}</a></p>
      </div>
    );
  }
  const rows = historyOf(o.state.payHist, p.id);
  return (
    <div className={s.wrap}>
      <PageHead title={o.say("person.title", { name: o.name(p.id) })} />
      <Card pad="md" informational>
        <p className={`${s.actions} ${s.muted}`}>{o.say("person.sub")}
          <Amt n={e.basicMonthly} /></p>
      </Card>
      <Card pad="md" container>
        {rows.length === 0 ? <p className={s.muted}>{o.say("person.none")}</p>
          : <HistoryTable o={o} rows={rows} />}
      </Card>
      <Card pad="md" informational>
        <ul className={s.where}>
          {rows.map((r) => <li key={r.effective}>{o.day(r.effective)}:{" "}
            {o.say("person.from", { id: r.file, line: r.line })}</li>)}
        </ul>
      </Card>
      <p className={s.actions}>
        <a href="#/payhist">{o.say("person.back")}</a>
        <a href="#/pay-run/more/prior">{o.say("imp.prior")}</a>
        <a href={`#/people/${p.id}`}>{o.name(p.id)}</a>
      </p>
    </div>
  );
}
