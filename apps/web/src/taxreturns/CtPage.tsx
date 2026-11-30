import { useMemo } from "react";
import { useLedger } from "../ledger/sources";
import { Tile, Tiles } from "../ui/Card";
import { DataTable } from "../ui/DataTable";
import s from "../otherpay/otherpay.module.css";
import { Fig, Page, Pill, TaxPdf } from "./bits";
import { ctReady, ctView, type CtView } from "./ct";
import { AdjForm, SbrForm } from "./CtParts";
import { ctLines, type CtLine } from "./explain-ct";
import { ncWords } from "./explain-vat";
import { locked, signOf, stageOf } from "./model";
import { ctDoc } from "./pdf";
import { SignOff } from "./SignOff";
import type { Tax } from "./useTax";

/**
 * The corporate tax workings of the open tax period, to the demo day:
 * accounting profit from the sales register and the demo ledger, the
 * adjustments, small business relief, taxable income, the bands, tax
 * and the due date; each line opens its working with its rule source
 * and status. The year is open: nothing is estimated for later months.
 */
function Lines(p: { t: Tax; lines: CtLine[] }) {
  const { say } = p.t;
  return (
    <section aria-labelledby="ct-lines" className={s.form}>
      <h2 id="ct-lines" className={s.h2}>{say("ct.lines")}</h2>
      <DataTable caption={say("ct.lines")} rows={p.lines}
        rowKey={(l) => l.id} rowData={(l) => ({ "data-line": l.id })}
        columns={[
          { key: "line", head: say("col.line"), rowHead: true,
            cell: (l) => l.sign === "less" ? say("less", { what: l.label })
              : l.label },
          { key: "amount", head: say("col.amount"), end: true,
            cell: (l) => <Fig value={l.value} ex={l.ex}
              none={l.words ?? say(`st.${l.status}`)} /> },
          { key: "status", head: say("col.status"), cell: (l) =>
            <Pill state={l.status}>{say(`ct.st.${l.status}`)}</Pill> },
        ]} />
    </section>
  );
}

function Notes(p: { t: Tax; v: CtView }) {
  const { say } = p.t;
  const warn = [say("ct.warn.open", { date: p.t.day(p.v.asOf) }),
    ...(p.v.payRunPosted ? [] : [say("ct.warn.payRun")])];
  return (
    <>
      <section aria-labelledby="ct-warn" className={s.form}>
        <h2 id="ct-warn" className={s.h2}>{say("warn.title")}</h2>
        <ul className={s.checks}>{warn.map((x) => <li key={x}>{x}</li>)}
        </ul>
      </section>
      <section aria-labelledby="ct-nc" className={s.form}>
        <h2 id="ct-nc" className={s.h2}>{say("nc.title")}</h2>
        <ul className={s.checks}>
          {[...ncWords(p.v.result.notComputed, say), say("nc.ctBooks"),
            say("nc.ctLater")].map((x) => <li key={x}>{x}</li>)}
        </ul>
      </section>
    </>
  );
}

export function CtPage(p: { t: Tax }) {
  const { t } = p;
  const { say, state } = t;
  const api = useLedger();
  const v = useMemo(() => ctView(api.ledger.journals, state.taxReturns,
    t.asOf), [api.ledger.journals, state.taxReturns, t.asOf]);
  const period = say("period", { from: t.day(v.period.start),
    to: t.day(v.period.end) });
  const lines = ctLines(v, t.ctx(period));
  const sign = signOf(state.taxReturns, v.key);
  const stage = stageOf(sign);
  const edit = t.work && !locked(sign);
  const after = lines.find((l) => l.id === "after")!;
  const taxable = lines.find((l) => l.id === "taxable")!;
  return (
    <Page say={say} on="ct" title={say("ct.title", { period })}
      state={say(`stage.${stage}`)}>
      <p className={s.honest}>{say("ct.lede", { date: t.day(v.asOf) })}</p>
      <Tiles cols={4}>
        <Tile label={say("ct.after")} figure={<Fig
          value={v.result.taxAfterRelief} ex={after.ex} size="lg"
          none={say("st.not-assessed")} />}
        fact={<>{say("ct.taxable")}{" "}<Fig value={v.result.taxableIncome}
          ex={taxable.ex} /></>} />
        <Tile label={say("f.period")} figure={<span className={s.small}>
          {period}</span>} />
        <Tile label={say("f.due")} figure={<span className={s.small}>
          {t.day(v.result.dueDate)}</span>} />
        <Tile label={say("f.stage")} figure={<span className={s.small}>
          <Pill state={stage}>{say(`stage.${stage}`)}</Pill></span>} />
      </Tiles>
      <Lines t={t} lines={lines} />
      <AdjForm t={t} v={v} edit={edit} />
      <SbrForm t={t} v={v} edit={edit} />
      <Notes t={t} v={v} />
      <SignOff t={t} ret="ct" sign={sign} ready={ctReady(v)} />
      <p className={s.honest}>{say("filing.note")}</p>
      <div className={s.actions}>
        <TaxPdf t={t} ret="ct" name={`corporate-tax-${v.period.start}`}
          doc={() => ctDoc(v, lines, t, period)} />
      </div>
    </Page>
  );
}
