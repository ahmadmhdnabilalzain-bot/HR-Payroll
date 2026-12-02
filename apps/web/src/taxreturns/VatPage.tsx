import { useMemo } from "react";
import { Explainable } from "../components/explain";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import {
  Banknote, CalendarCheck, CalendarDays, ShieldCheck,
} from "../ui/kit/icons";
import { Fig, Page, TaxPdf } from "./bits";
import { docLabel, dueExplain, lineExplain, ncWords } from "./explain-vat";
import { vatLines, type VatLine } from "./lines";
import { locked, signOf, stageOf } from "./model";
import { vatDoc } from "./pdf";
import { SignOff } from "./SignOff";
import tp from "./tax-pages.module.css";
import type { Tax } from "./useTax";
import { vatReady, vatView, type VatView } from "./vat";
import { Chip, Claims, Portal } from "./VatParts";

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
    <Card as="section" labelledBy="vat-problems" pad="md" className={tp.full}>
      <SectionHeader id="vat-problems"
        title={say("problems.title", { n: v.result.problems.length })} />
      <ul className={tp.list}>
        {v.result.problems.map((x) => (
          <li key={`${x.code}:${x.box ?? ""}`} data-problem={x.code}>
            {say(`prob.${x.code}`, { box: x.box ?? "" })}
            {x.docIds.length > 0 && `: ${x.docIds.map(label).join("; ")}`}
          </li>))}
      </ul>
    </Card>
  );
}

function BoxRow(p: { t: Tax; v: VatView; l: VatLine; period: string }) {
  const { t, v, l } = p;
  const { say } = t;
  const ex = lineExplain(v, l, t.ctx(p.period));
  const cell = (x: typeof l.vat, col: "amount" | "vat" | "adjustment") =>
    !l.cols.includes(col) ? null
      : <Fig value={x} ex={ex} none={say(`st.${l.status}`)} />;
  return (
    <tr data-box={l.id}>
      <th scope="row">{ex.title}</th>
      <td className={tp.num}>{cell(l.amount, "amount")}</td>
      <td className={tp.num}>{l.box === "15" ? <Explainable explanation={ex}>
        {say(l.flag === null ? "box15.na" : l.flag ? "box15.yes"
          : "box15.no")}</Explainable> : cell(l.vat, "vat")}</td>
      <td className={tp.num}>{cell(l.adj, "adjustment")}</td>
      <td><Chip state={l.status}>{say(`st.${l.status}`)}</Chip></td>
    </tr>
  );
}

function Boxes(p: { t: Tax; v: VatView; period: string }) {
  const { say } = p.t;
  return (
    <Card container as="section" labelledBy="vat-boxes" pad="md"
        className={tp.full}>
      <SectionHeader id="vat-boxes" title={say("boxes.title")} />
      <p className={tp.lede}>{say("boxes.lede")}</p>
      <div className={tp.tableWrap}>
        <table className={tp.table}>
          <thead><tr>
            <th scope="col">{say("col.box")}</th>
            <th scope="col" className={tp.num}>{say("col.amount")}</th>
            <th scope="col" className={tp.num}>{say("col.vat")}</th>
            <th scope="col" className={tp.num}>{say("col.adj")}</th>
            <th scope="col">{say("col.status")}</th>
          </tr></thead>
          <tbody>{vatLines(p.v).map((l) => <BoxRow key={l.id} t={p.t}
            v={p.v} l={l} period={p.period} />)}</tbody>
        </table>
      </div>
    </Card>
  );
}

function Notes(p: { t: Tax; v: VatView }) {
  const { say } = p.t;
  const r = p.v.result;
  return (
    <>
      {r.warnings.length > 0 && (
        <Card as="section" labelledBy="vat-warn" pad="md"
          informational className={tp.half}>
          <SectionHeader id="vat-warn" title={say("warn.title")} />
          <ul className={tp.list}>{r.warnings.map((w, i) => (
            <li key={i} data-warning={w.code}>{say(`warn.${w.code}`,
              { box: w.box ?? "" })}</li>))}</ul>
        </Card>)}
      <Card as="section" labelledBy="vat-nc" pad="md" className={tp.half}>
        <SectionHeader id="vat-nc" title={say("nc.title")} />
        <ul className={tp.list}>
          {[...ncWords(r.notComputed, say), say("nc.claims"),
            say("nc.adjust"), say("nc.holidays")].map((x) =>
            <li key={x}>{x}</li>)}
        </ul>
      </Card>
    </>
  );
}

export function VatPage(p: { t: Tax }) {
  const { t } = p;
  const { say, state } = t;
  const sales = state.sales;
  const v = useMemo(() => vatView(state.payables, state.taxReturns,
    t.asOf, { sales }), [state.payables, state.taxReturns, t.asOf, sales]);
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
      <div className={tp.grid}>
        <Card variant="flat" pad="md" className={tp.full}>
          <p className={tp.lede}>{say("vat.lede")}</p>
        </Card>
        <StatTile flat className={tp.stat} icon={CalendarDays}
          label={say("f.period")} value={period} />
        <StatTile flat className={tp.stat} icon={CalendarCheck}
          label={say("f.due")} value={<Explainable
            explanation={dueExplain(v, t.ctx(period))}>
            {t.day(v.due.dueDate)}</Explainable>} />
        <StatTile flat className={tp.stat} icon={ShieldCheck}
          label={say("f.stage")} value={<span className={tp.chips}>
            <Chip state={stage}>{say(`stage.${stage}`)}</Chip>{" "}
            <Chip state={r.status}>{say(`vst.${r.status}`)}</Chip>
          </span>} />
        <StatTile flat className={tp.stat} icon={Banknote}
          label={say("f.payable")} value={<Fig value={r.box14} size="md"
            none={say("vst.incomplete")}
            ex={lineExplain(v, b14, t.ctx(period))} />} />
        <Problems t={t} v={v} />
        <Claims t={t} v={v} edit={edit} />
        <Portal t={t} v={v} edit={edit} />
        <Boxes t={t} v={v} period={period} />
        <Notes t={t} v={v} />
        <Card container pad="md" className={tp.full}>
          <SignOff t={t} ret="vat" sign={sign} ready={vatReady(v)} />
        </Card>
        <Card container variant="flat" pad="md" className={tp.full}>
          <p className={tp.lede}>{say("filing.note")}</p>
          <div className={tp.actions}>
            <TaxPdf t={t} ret="vat" name={`vat-return-${v.period.start}`}
              doc={() => vatDoc(v, t, period)} />
          </div>
        </Card>
      </div>
    </Page>
  );
}
