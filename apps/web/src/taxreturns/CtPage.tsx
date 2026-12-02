import { useMemo } from "react";
import { useLedger } from "../ledger/sources";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import {
  Banknote, CalendarCheck, CalendarDays, Receipt, ShieldCheck,
} from "../ui/kit/icons";
import { Fig, Page, TaxPdf } from "./bits";
import { AdjForm, SbrForm } from "./CtParts";
import { ctReady, ctView, type CtView } from "./ct";
import { ctLines, type CtLine } from "./explain-ct";
import { ncWords } from "./explain-vat";
import { locked, signOf, stageOf } from "./model";
import { ctDoc } from "./pdf";
import { SignOff } from "./SignOff";
import tp from "./tax-pages.module.css";
import type { Tax } from "./useTax";
import { Chip } from "./VatParts";

/**
 * The corporate tax workings of the open tax period, to the demo day:
 * accounting profit from the sales register and the demo ledger, the
 * adjustments, small business relief, taxable income, the bands, tax
 * and the due date; each line opens its working with its rule source
 * and status. The year is open: nothing is estimated for later months.
 */
function Row(p: { t: Tax; l: CtLine }) {
  const { t, l } = p;
  const { say } = t;
  return (
    <tr data-line={l.id}>
      <th scope="row">{l.sign === "less" ? say("less", { what: l.label })
        : l.label}</th>
      <td className={tp.num}>
        <Fig value={l.value} ex={l.ex} none={l.words ?? say(
          `st.${l.status}`)} /></td>
      <td><Chip state={l.status}>{say(`ct.st.${l.status}`)}</Chip></td>
    </tr>
  );
}

function Lines(p: { t: Tax; lines: CtLine[] }) {
  const { say } = p.t;
  return (
    <Card container as="section" labelledBy="ct-lines" pad="md"
        className={tp.full}>
      <SectionHeader id="ct-lines" title={say("ct.lines")} />
      <div className={tp.tableWrap}>
        <table className={tp.table}>
          <thead><tr>
            <th scope="col">{say("col.line")}</th>
            <th scope="col" className={tp.num}>{say("col.amount")}</th>
            <th scope="col">{say("col.status")}</th>
          </tr></thead>
          <tbody>{p.lines.map((l) => <Row key={l.id} t={p.t} l={l} />)}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Notes(p: { t: Tax; v: CtView }) {
  const { say } = p.t;
  const warn = [say("ct.warn.open", { date: p.t.day(p.v.asOf) }),
    ...(p.v.payRunPosted ? [] : [say("ct.warn.payRun")])];
  return (
    <>
      <Card as="section" labelledBy="ct-warn" pad="md"
        informational className={tp.half}>
        <SectionHeader id="ct-warn" title={say("warn.title")} />
        <ul className={tp.list}>{warn.map((x) => <li key={x}>{x}</li>)}
        </ul>
      </Card>
      <Card as="section" labelledBy="ct-nc" pad="md" className={tp.half}>
        <SectionHeader id="ct-nc" title={say("nc.title")} />
        <ul className={tp.list}>
          {[...ncWords(p.v.result.notComputed, say), say("nc.ctBooks"),
            say("nc.ctLater")].map((x) => <li key={x}>{x}</li>)}
        </ul>
      </Card>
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
      <div className={tp.grid}>
        <Card variant="flat" pad="md" className={tp.full}>
          <p className={tp.lede}>
            {say("ct.lede", { date: t.day(v.asOf) })}</p>
        </Card>
        <StatTile flat className={tp.stat} icon={CalendarDays}
          label={say("f.period")} value={period} />
        <StatTile flat className={tp.stat} icon={CalendarCheck}
          label={say("f.due")} value={t.day(v.result.dueDate)} />
        <StatTile flat className={tp.stat} icon={ShieldCheck}
          label={say("f.stage")} value={<Chip state={stage}>
            {say(`stage.${stage}`)}</Chip>} />
        <StatTile flat className={tp.stat} icon={Banknote}
          label={say("ct.after")} value={<Fig value={v.result.taxAfterRelief}
            ex={after.ex} size="md" none={say("st.not-assessed")} />} />
        <StatTile flat className={tp.stat} icon={Receipt}
          label={say("ct.taxable")} value={<Fig
            value={v.result.taxableIncome} ex={taxable.ex} />} />
        <Lines t={t} lines={lines} />
        <AdjForm t={t} v={v} edit={edit} />
        <SbrForm t={t} v={v} edit={edit} />
        <Notes t={t} v={v} />
        <Card container pad="md" className={tp.full}>
          <SignOff t={t} ret="ct" sign={sign} ready={ctReady(v)} />
        </Card>
        <Card container variant="flat" pad="md" className={tp.full}>
          <p className={tp.lede}>{say("filing.note")}</p>
          <div className={tp.actions}>
            <TaxPdf t={t} ret="ct" name={`corporate-tax-${v.period.start}`}
              doc={() => ctDoc(v, lines, t, period)} />
          </div>
        </Card>
      </div>
    </Page>
  );
}
