import { useMemo } from "react";
import { Explainable } from "../components/explain";
import { Tile, Tiles } from "../ui/Card";
import { DataTable } from "../ui/DataTable";
import s from "../otherpay/otherpay.module.css";
import { Fig, Page, Pill, TaxPdf } from "./bits";
import { docLabel, dueExplain, lineExplain, ncWords } from "./explain-vat";
import { vatLines, type VatLine } from "./lines";
import { locked, signOf, stageOf } from "./model";
import { vatDoc } from "./pdf";
import { SignOff } from "./SignOff";
import type { Tax } from "./useTax";
import { vatReady, vatView, type VatView } from "./vat";
import { Claims, Portal } from "./VatParts";

/**
 * The VAT return's workings for the period that ended before the demo
 * day: problems the engine found, the input tax each purchase claims,
 * the boxes entered from the authority's portal, the return box by box
 * (each figure opens its working), warnings, what is not computed, the
 * sign-off and the PDF prepared for filing.
 */
function Problems(p: { t: Tax; v: VatView }) {
  const { t, v } = p;
  const { say } = t;
  const label = (id: string): string => {
    const d = v.docs.find((x) => x.id === id);
    return d === undefined ? id : docLabel(d, say);
  };
  if (v.result.problems.length === 0) return null;
  return (
    <section aria-labelledby="vat-problems" className={s.form}>
      <h2 id="vat-problems" className={s.h2}>
        {say("problems.title", { n: v.result.problems.length })}</h2>
      <ul className={s.checks}>
        {v.result.problems.map((x) => (
          <li key={`${x.code}:${x.box ?? ""}`} data-problem={x.code}>
            {say(`prob.${x.code}`, { box: x.box ?? "" })}
            {x.docIds.length > 0 && `: ${x.docIds.map(label).join("; ")}`}
          </li>))}
      </ul>
    </section>
  );
}

function Boxes(p: { t: Tax; v: VatView; period: string }) {
  const { t, v } = p;
  const { say } = t;
  const exOf = (l: VatLine) => lineExplain(v, l, t.ctx(p.period));
  const cell = (l: VatLine, x: VatLine["vat"],
    col: "amount" | "vat" | "adjustment") => !l.cols.includes(col) ? null
    : <Fig value={x} ex={exOf(l)} none={say(`st.${l.status}`)} />;
  return (
    <section aria-labelledby="vat-boxes" className={s.form}>
      <h2 id="vat-boxes" className={s.h2}>{say("boxes.title")}</h2>
      <p className={s.muted}>{say("boxes.lede")}</p>
      <DataTable caption={say("boxes.title")} rows={vatLines(v)}
        rowKey={(l) => l.id} rowData={(l) => ({ "data-box": l.id })}
        columns={[
          { key: "box", head: say("col.box"), rowHead: true,
            cell: (l) => exOf(l).title },
          { key: "amount", head: say("col.amount"), end: true,
            cell: (l) => cell(l, l.amount, "amount") },
          { key: "vat", head: say("col.vat"), end: true, cell: (l) =>
            l.box === "15" ? <Explainable explanation={exOf(l)}>
              {say(l.flag === null ? "box15.na" : l.flag ? "box15.yes"
                : "box15.no")}</Explainable> : cell(l, l.vat, "vat") },
          { key: "adj", head: say("col.adj"), end: true,
            cell: (l) => cell(l, l.adj, "adjustment") },
          { key: "status", head: say("col.status"), cell: (l) =>
            <Pill state={l.status}>{say(`st.${l.status}`)}</Pill> },
        ]} />
    </section>
  );
}

function Notes(p: { t: Tax; v: VatView }) {
  const { say } = p.t;
  const r = p.v.result;
  return (
    <>
      {r.warnings.length > 0 && (
        <section aria-labelledby="vat-warn" className={s.form}>
          <h2 id="vat-warn" className={s.h2}>{say("warn.title")}</h2>
          <ul className={s.checks}>{r.warnings.map((w, i) => (
            <li key={i} data-warning={w.code}>{say(`warn.${w.code}`,
              { box: w.box ?? "" })}</li>))}</ul>
        </section>)}
      <section aria-labelledby="vat-nc" className={s.form}>
        <h2 id="vat-nc" className={s.h2}>{say("nc.title")}</h2>
        <ul className={s.checks}>
          {[...ncWords(r.notComputed, say), say("nc.claims"),
            say("nc.adjust"), say("nc.holidays")].map((x) =>
            <li key={x}>{x}</li>)}
        </ul>
      </section>
    </>
  );
}

export function VatPage(p: { t: Tax }) {
  const { t } = p;
  const { say, state } = t;
  const v = useMemo(() => vatView(state.payables, state.taxReturns,
    t.asOf), [state.payables, state.taxReturns, t.asOf]);
  const period = say("period", { from: t.day(v.period.start),
    to: t.day(v.period.end) });
  const sign = signOf(state.taxReturns, v.key);
  const stage = stageOf(sign);
  const edit = t.work && !locked(sign);
  const r = v.result;
  const b14 = vatLines(v).find((l) => l.box === "14")!;
  return (
    <Page say={say} on="vat" title={say("vat.title", { period })}
      state={say(`stage.${stage}`)}>
      <p className={s.honest}>{say("vat.lede")}</p>
      <Tiles cols={4}>
        <Tile label={say("f.payable")} figure={<Fig value={r.box14}
          size="lg" none={say("vst.incomplete")}
          ex={lineExplain(v, b14, t.ctx(period))} />} />
        <Tile label={say("f.period")} figure={<span className={s.small}>
          {period}</span>} />
        <Tile label={say("f.due")} figure={<span className={s.small}>
          <Explainable explanation={dueExplain(v, t.ctx(period))}>
            {t.day(v.due.dueDate)}</Explainable></span>} />
        <Tile label={say("f.stage")} figure={<span className={s.small}>
          <Pill state={stage}>{say(`stage.${stage}`)}</Pill>{" "}
          <Pill state={r.status}>{say(`vst.${r.status}`)}</Pill></span>} />
      </Tiles>
      <Problems t={t} v={v} />
      <Claims t={t} v={v} edit={edit} />
      <Portal t={t} v={v} edit={edit} />
      <Boxes t={t} v={v} period={period} />
      <Notes t={t} v={v} />
      <SignOff t={t} ret="vat" sign={sign} ready={vatReady(v)} />
      <p className={s.honest}>{say("filing.note")}</p>
      <div className={s.actions}>
        <TaxPdf t={t} ret="vat" name={`vat-return-${v.period.start}`}
          doc={() => vatDoc(v, t, period)} />
      </div>
    </Page>
  );
}
