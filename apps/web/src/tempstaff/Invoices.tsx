import { fils } from "@payroll/engine";
import { useState } from "react";
import { Explainable } from "../components/explain";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Empty } from "../ui/templates";
import { addDays, mondayOf } from "./dates";
import { useTemp } from "./ctx";
import { diffExplain, expectedExplain } from "./explain";
import { hoursText } from "./hours";
import { mayAct, seesPay, workingFor } from "./model";
import { Field, Pick } from "./parts";
import { invoiceId } from "./state";
import s from "./tempstaff.module.css";
import { rateOf } from "./Workers";

const F = (n: number) => fils(BigInt(n));

/** `#/tempstaff/invoices`: per agency and period, the hours signed off
 * times the agreed rates is what the invoice should be. The agency's
 * own total is written beside it; the difference is shown, and a
 * check can be marked ready for payables (a record only: nothing is
 * posted anywhere). */
export function Invoices() {
  const { tx, lang, state, on, by, dispatch, say } = useTemp();
  const last = addDays(mondayOf(on), -7);
  const weeks = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) =>
    addDays(mondayOf(on), -7 * i)).reverse();
  const [agencyId, setAgencyId] = useState(state.tmpAgencies[0]?.id ?? "");
  const [from, setFrom] = useState(last);
  const [to, setTo] = useState(last);
  const [total, setTotal] = useState("");
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  if (!seesPay(state)) {
    return (
      <Card informational variant="tinted" tone="info" pad="md">
        <p className={s.body} role="status" data-testid="temp-outside">
          {tx("noPayHere")}</p>
      </Card>);
  }
  const inv = state.tmpInvoices.find((x) =>
    x.id === invoiceId(agencyId, from, to));
  const w = workingFor(state, agencyId, from, to, inv?.totalFils ?? null);
  const typed = rateOf(total) ?? (total.trim() === "0" ? 0 : null);
  const who = (id: string): string =>
    state.tmpWorkers.find((x) => x.id === id)?.name ?? id;
  const act = mayAct(state);
  const diff = w.diff;
  const ready = inv !== undefined && inv.handoff === null &&
    w.waiting === 0 && w.lines.length > 0 &&
    (diff === 0 || note.trim() !== "");
  const label = `${formatDate(from, lang)} - ${formatDate(addDays(to, 6),
    lang)}`;
  return (
    <div className={s.block}>
      <Card informational variant="tinted" tone="info" pad="md">
        <p className={s.body}>{tx("invoiceRule")}</p>
      </Card>
      {state.tmpAgencies.length === 0 ? (
        <Empty compact title={tx("noAgency")} />
      ) : (<>
        <Card pad="md" container>
          <div className={s.fields}>
            <Pick id="iv-agency" label={tx("agency")} value={agencyId}
              onChange={setAgencyId} options={state.tmpAgencies.map((a) =>
                ({ value: a.id, label: a.name }))} />
            <Pick id="iv-from" label={tx("fromWeek")} value={from}
              onChange={(v) => { setFrom(v); if (to < v) setTo(v); }}
              options={weeks.map((d) => ({ value: d,
                label: formatDate(d, lang) }))} />
            <Pick id="iv-to" label={tx("toWeek")} value={to}
              onChange={(v) => { setTo(v); if (from > v) setFrom(v); }}
              options={weeks.map((d) => ({ value: d,
                label: formatDate(d, lang) }))} />
          </div>
        </Card>
        <div data-testid="temp-invoice">
          <Card container pad="md">
            <SectionHeader level={3} title={label} />
            <dl className={s.facts}>
              <dt>{tx("hoursSigned")}</dt>
              <dd data-testid="inv-hours">{tx("hoursN",
                { h: hoursText(w.minutes) })}</dd>
              <dt>{tx("expected")}</dt>
              <dd data-testid="inv-expected">
                <Explainable explanation={expectedExplain(tx, lang, w, who,
                  `${agencyId} ${label}`)}>
                  <Money value={F(w.expected)} size="md" tween={false} />
                </Explainable></dd>
              <dt>{tx("invoiceTotal")}</dt>
              <dd data-testid="inv-total">{inv === undefined
                ? tx("notRecorded")
                : <Money value={F(inv.totalFils)} size="md"
                  tween={false} />}</dd>
              <dt>{tx("difference")}</dt>
              <dd data-testid="inv-diff">{diff === null
                ? tx("notRecorded")
                : (<Explainable explanation={diffExplain(tx, w,
                  `${agencyId} ${label}`)}>
                  <Money value={F(diff)} size="md" tween={false}
                    signed /></Explainable>)}</dd>
            </dl>
            {w.waiting > 0 && (
              <Card informational variant="tinted" tone="attention" pad="sm">
                <p className={s.body}>
                  {tx("waitingSheets", { n: w.waiting })}</p>
              </Card>)}
            {w.declined > 0 && (
              <Card informational variant="tinted" tone="attention" pad="sm">
                <p className={s.body}>
                  {tx("declinedSheets", { n: w.declined })}</p>
              </Card>)}
            {w.lines.length === 0 && (
              <p className={s.muted}>{tx("noSignedHours")}</p>)}
          </Card>
        </div>
        {act && inv?.handoff == null && (
          <Card as="section" pad="md" container>
            <form className={s.fields} aria-label={tx("recordTotal")}
              onSubmit={(e) => {
                e.preventDefault();
                if (typed === null || ref.trim() === "") return;
                dispatch({ type: "tmp-invoice-total", agencyId, from, to,
                  totalFils: typed, invoiceRef: ref, on, by });
                say("toastTotal");
              }}>
              <Field id="iv-total" label={tx("invoiceTotal")} value={total}
                onChange={setTotal} hint="0.00" />
              <Field id="iv-ref" label={tx("invoiceNo")} value={ref}
                onChange={setRef} />
              <div className={`${s.row} ${s.wide}`}>
                <button type="submit" disabled={typed === null ||
                  ref.trim() === ""} className={`${b.btn} ${b.primary}`}>
                  {tx("recordTotal")}</button>
              </div>
            </form>
          </Card>)}
        {inv?.handoff != null ? (
          <div data-testid="inv-ready">
            <Card container pad="md">
              <StatusChip tone="positive">{tx("readyForPayables")}
              </StatusChip>
              <p className={s.muted}>{tx("readyNote",
                { date: formatDate(inv.handoff.on, lang) })}</p>
              {inv.handoff.note !== "" && (
                <Card informational variant="flat" pad="sm">
                  <p className={s.body}>{inv.handoff.note}</p>
                </Card>)}
              {act && (
                <div className={s.row}>
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    onClick={() => {
                      dispatch({ type: "tmp-invoice-take-back", id: inv.id,
                        on, by });
                      say("toastTakenBack");
                    }}>{tx("takeBack")}</button>
                </div>)}
            </Card>
          </div>
        ) : act && inv !== undefined && (
          <Card as="section" pad="md" container>
            <form className={s.fields} aria-label={tx("markReady")}
              onSubmit={(e) => {
                e.preventDefault();
                if (!ready) return;
                dispatch({ type: "tmp-invoice-handoff", id: inv.id, note,
                  on, by });
                setNote("");
                say("toastReady");
              }}>
              {diff !== 0 && (
                <Field id="iv-note" label={tx("differenceNote")}
                  value={note} onChange={setNote} />)}
              <p className={`${s.muted} ${s.wide}`}>{tx("readyHint")}</p>
              <div className={`${s.row} ${s.wide}`}>
                <button type="submit" disabled={!ready}
                  className={`${b.btn} ${b.primary}`}>{tx("markReady")}
                </button>
              </div>
            </form>
          </Card>)}
      </>)}
    </div>
  );
}
