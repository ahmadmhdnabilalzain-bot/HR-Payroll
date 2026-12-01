import { useMemo } from "react";
import { whyNotPlace } from "../ledger/state";
import { useLedger, type LedgerApi } from "../ledger/sources";
import s from "../otherpay/otherpay.module.css";
import { Fig, Page, Pill, TaxPdf } from "./bits";
import { ctReadyFor, ctView, type CtView } from "./ct";
import { AdjForm, SbrForm } from "./CtParts";
import { ctLines, type CtLine } from "./explain-ct";
import { ncWords } from "./explain-vat";
import { locked, signOf, stageOf } from "./model";
import { provisionDraft, provisionOf, type Provision } from "./provision";
import { ctDoc } from "./pdf";
import b from "../ui/button.module.css";
import { SignOff } from "./SignOff";
import type { Tax } from "./useTax";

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
      <td className={s.num}>
        <Fig value={l.value} ex={l.ex} none={l.words ?? say(
          `st.${l.status}`)} /></td>
      <td><Pill state={l.status}>{say(`ct.st.${l.status}`)}</Pill></td>
    </tr>
  );
}

function Lines(p: { t: Tax; lines: CtLine[] }) {
  const { say } = p.t;
  return (
    <section aria-labelledby="ct-lines" className={s.form}>
      <h2 id="ct-lines" className={s.h2}>{say("ct.lines")}</h2>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr>
            <th scope="col">{say("col.line")}</th>
            <th scope="col" className={s.num}>{say("col.amount")}</th>
            <th scope="col">{say("col.status")}</th>
          </tr></thead>
          <tbody>{p.lines.map((l) => <Row key={l.id} t={p.t} l={l} />)}
          </tbody>
        </table>
      </div>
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

/**
 * The provision: proposed from the register, signed by a second person in
 * the ledger's own journal engine, posted once. Shown as the state the
 * ledger holds, never as a figure the screen keeps.
 */
function Provisioning(p: { t: Tax; v: CtView; prov: Provision;
  api: LedgerApi; period: string; edit: boolean }) {
  const { t, v, prov, api } = p;
  const { say } = t;
  const propose = p.edit && api.canAct && prov.kind === "open";
  return (
    <section aria-labelledby="ct-prov" className={s.form}>
      <h2 id="ct-prov" className={s.h2}>{say("ct.prov.title")}</h2>
      <p className={s.muted}>{say("ct.prov.lede")}</p>
      <p>{say(`ct.prov.${prov.kind}`)}</p>
      {propose && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => {
              if (prov.kind !== "open") return;
              api.log({ kind: "j-prepare", ...provisionDraft(v, t.asOf,
                prov.amount, { memo: say("ct.prov.memo", { period: p.period }),
                  reason: say("ct.prov.reason"),
                  debit: say("ct.prov.dr"), credit: say("ct.prov.cr") }) });
            }}>{say("ct.prov.propose")}</button>
        </div>)}
    </section>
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
  const prov = provisionOf(v, api.s.ledgerLog, api.ledger.journals,
    api.mode);
  const lines = ctLines(v, t.ctx(period), prov);
  const sign = signOf(state.taxReturns, v.key);
  const stage = stageOf(sign);
  // A closed ledger month takes no workings: the register is read only.
  const closed = whyNotPlace(api.s.ledgerLog, t.asOf) !== null;
  const edit = t.work && !locked(sign) && !closed;
  const after = lines.find((l) => l.id === "after")!;
  const taxable = lines.find((l) => l.id === "taxable")!;
  return (
    <Page say={say} on="ct" title={say("ct.title", { period })}
      state={say(`stage.${stage}`)}>
      <p className={s.honest}>{say("ct.lede", { date: t.day(v.asOf) })}</p>
      {closed && <p className={s.note}>{say("ct.closed")}</p>}
      <dl className={s.where}>
        <dt>{say("f.period")}</dt><dd>{period}</dd>
        <dt>{say("f.due")}</dt><dd>{t.day(v.result.dueDate)}</dd>
        <dt>{say("f.stage")}</dt>
        <dd><Pill state={stage}>{say(`stage.${stage}`)}</Pill></dd>
        <dt>{say("ct.after")}</dt>
        <dd><Fig value={v.result.taxAfterRelief} ex={after.ex} size="md"
          none={say("st.not-assessed")} /></dd>
        <dt>{say("ct.taxable")}</dt>
        <dd><Fig value={v.result.taxableIncome} ex={taxable.ex} /></dd>
      </dl>
      <Lines t={t} lines={lines} />
      <Provisioning t={t} v={v} prov={prov} api={api} period={period}
        edit={edit} />
      <AdjForm t={t} v={v} edit={edit} />
      <SbrForm t={t} v={v} edit={edit} />
      <Notes t={t} v={v} />
      <SignOff t={t} ret="ct" sign={sign}
        ready={ctReadyFor(state.taxReturns, t.asOf, v.revenue)}
        revenue={Number(v.revenue)} />
      <p className={s.honest}>{say("filing.note")}</p>
      <div className={s.actions}>
        <TaxPdf t={t} ret="ct" name={`corporate-tax-${v.period.start}`}
          doc={() => ctDoc(v, lines, t, period)} />
      </div>
    </Page>
  );
}
