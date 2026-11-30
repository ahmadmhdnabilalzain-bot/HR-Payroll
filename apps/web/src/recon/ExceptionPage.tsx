import { useState } from "react";
import type { ReconException, ReconPeriod, ResolutionKind }
  from "../demo/data/recon-types";
import { hrefOf } from "../demo/route";
import { stateOf } from "../otherpay/model";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { IssuedNote, useFileIssued } from "../payrun/flow/IssuedNote";
import { RowIban } from "../payrun/RowIban";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useMaskText } from "../ui/mask";
import { useToast } from "../ui/Toast";
import { KeyValues, RecordTabs } from "../ui/templates";
import { dayMonth, whoIs } from "../pay/derive";
import { NotFound } from "../pay/parts";
import {
  mayPrepare,
  periodHref,
  ruleOf,
  useRecon,
  useWho,
} from "./model";
import s from "./recon.module.css";
import { useReconWords } from "./words";
import { payrollBank } from "../tenant/say";

const OTHER: ResolutionKind[] = ["bank-charge", "not-payroll"];

/** The actions in place: the proposed fix first, as one tap. */
function Actions(p: { e: ReconException; period: ReconPeriod }) {
  const { e, period } = p;
  const toast = useToast();
  const who = useWho();
  const { data, state, dispatch } = useDemo();
  const [fixing, setFixing] = useState(false);
  const issued = useFileIssued();
  const r = useRecon(period);
  const words = useReconWords();
  const item = data.recon.expected(period).find((x) => x.id === e.itemId);
  const emp = item?.employeeId ?? null;
  const settle = (kind: ResolutionKind, extra?: () => void): void => {
    dispatch({ type: "recon-resolve", period, entries: [{ id: e.id,
      res: { kind, ...who } }] });
    extra?.();
    toast.show(`${data.recon.resolutionWord[kind]}`, () => dispatch(
      { type: "recon-unresolve", period, ids: [e.id] }));
  };
  if (r.locked) return <p className={s.note}>Signed off. The period is
    locked.</p>;
  if (!mayPrepare(state)) return <p className={s.note}>HR settles each
    exception. The General manager signs off the whole month.</p>;
  if (e.resolution !== null) {
    return (
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => {
          dispatch({ type: "recon-unresolve", period, ids: [e.id] });
          if (e.resolution?.kind === "hold" && emp !== null) {
            dispatch({ type: "salary-release", employeeId: emp });
          }
        }}>Undo: reopen this exception</button>
    );
  }
  const rule = ruleOf(e, who);
  const reissue = e.proposal.kind === "reissue" && emp !== null;
  const entered = emp !== null && state.ibans[emp] !== undefined;
  const holdable = emp !== null && e.klass !== "bank-only";
  /* The file is issued, so the way back is a rectification: once one for
   * this person is recorded as paid, the exception can be settled. */
  const rectified = state.otherPay.items.find((o) => o.type ===
    "rectification" && o.payee === emp && stateOf(o) === "paid");
  return (
    <>
      {reissue && !entered && issued && rectified !== undefined && (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => settle("reissue")}>
          Settled by rectification {rectified.id}</button>
      )}
      {reissue && !entered && issued && rectified === undefined && (
        <IssuedNote />)}
      {reissue && !entered && !issued && (
        fixing ? (
          <RowIban employeeId={emp} name={item?.name ?? ""}
            onSave={(value) => {
              dispatch({ type: "iban", employeeId: emp, value });
              setFixing(false);
            }} onCancel={() => setFixing(false)} />
        ) : (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setFixing(true)}>{e.proposal.label}</button>
        )
      )}
      {/* KEEP (owner call, LEDGER 24bf): "Re-issue in the next file"
        * stays for a returned line, unless that line is handled
        * elsewhere (a paid rectification, above). The note says so. */}
      {reissue && entered && (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => settle("reissue")}>Re-issue in the next file
        </button>
      )}
      {reissue && (
        <p className={s.note} data-note="reissue-keep">
          {words("reissue.keep")}</p>
      )}
      {!reissue && (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => settle(e.proposal.kind)}>{e.proposal.label}
        </button>
      )}
      {rule !== null && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            const id = `rule-new-${String(state.recon.nextRule)}`;
            dispatch({ type: "recon-rule-add", rule });
            toast.show("Rule learned: next month it settles itself",
              () => dispatch({ type: "recon-rule-remove", id }));
          }}>{e.proposal.label} and remember</button>
      )}
      {e.klass === "bank-only" && OTHER.filter((k) => k !== e.proposal.kind)
        .map((k) => (
          <button key={k} type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => settle(k)}>{k === "bank-charge"
              ? "Mark as a bank charge" : "Mark as not payroll"}</button>
        ))}
      {issued && holdable &&
        !(reissue && !entered) && <IssuedNote />}
      {!issued && holdable && (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => settle("hold", () => dispatch({
            type: "salary-hold", hold: { employeeId: emp, reason:
              "Bank reconciliation: payment not confirmed", ...who } }))}>
          Hold this person's pay</button>
      )}
    </>
  );
}

/** The bank message, drafted; one tap sends it in the app. */
function Draft(p: { e: ReconException; period: ReconPeriod }) {
  const mask = useMaskText();
  const toast = useToast();
  const who = useWho();
  const { state, dispatch } = useDemo();
  const [text, setText] = useState(p.e.draft);
  const r = useRecon(p.period);
  const may = mayPrepare(state) && !r.locked && p.e.resolution === null;
  const sent = p.e.resolution?.message;
  return (
    <section className={s.stack}
      aria-label={`Message to ${payrollBank()}`}>
      <h2 className={s.h2}>Message to {payrollBank()}</h2>
      {may ? (
        <>
          <label className="visually-hidden" htmlFor="bank-msg">
            Message to {payrollBank()}</label>
          <textarea id="bank-msg" className={s.draft} value={mask(text)}
            readOnly={mask(text) !== text}
            onChange={(ev) => setText(ev.target.value)} />
          <div className={s.acts}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                dispatch({ type: "recon-resolve", period: p.period,
                  entries: [{ id: p.e.id, res: { kind: "raised", ...who,
                    message: text } }] });
                toast.show(`Message sent to ${payrollBank()}`, () =>
                  dispatch({ type: "recon-unresolve", period: p.period,
                    ids: [p.e.id] }));
              }}>Send to {payrollBank()}</button>
          </div>
        </>
      ) : <p className={s.note}>{mask(sent ?? p.e.draft)}</p>}
      <p className={s.note}>Sent inside the app. Nothing is emailed.</p>
    </section>
  );
}

/** Match a bank-side line to a payment by hand. */
function MatchByHand(p: { e: ReconException; period: ReconPeriod }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const r = useRecon(p.period);
  const [pick, setPick] = useState("");
  const lineId = p.e.lineIds[0];
  const free = r.result.exceptions.filter((x) => x.klass === "payroll-only")
    .map((x) => data.recon.expected(p.period).find((i) => i.id === x.itemId))
    .filter((x) => x !== undefined);
  if (p.e.klass !== "bank-only" || lineId === undefined || r.locked ||
    !mayPrepare(state) || p.e.resolution !== null || free.length === 0) {
    return null;
  }
  return (
    <section className={s.stack} aria-label="Match by hand">
      <h2 className={s.h2}>Match to a payment</h2>
      <label htmlFor="match-pick" className={s.note}>Pick the payroll
        payment this line paid</label>
      <select id="match-pick" className={s.pick} value={pick}
        onChange={(ev) => setPick(ev.target.value)}>
        <option value="">Choose a payment</option>
        {free.map((x) => <option key={x.id} value={x.id}>{x.name}, {x.source}
        </option>)}
      </select>
      <div className={s.acts}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={pick === ""} onClick={() => {
            dispatch({ type: "recon-match", period: p.period, lineId,
              itemId: pick });
            toast.show("Matched by hand", () => dispatch({
              type: "recon-unmatch", period: p.period, lineId }));
          }}>Match</button>
      </div>
    </section>
  );
}

/** `#/pay-run/recon/<period>/<exception id>`: one exception. */
export function ExceptionPage(p: { period: ReconPeriod; id: string }) {
  const { lang } = useLocale();
  const mask = useMaskText();
  const { data } = useDemo();
  const r = useRecon(p.period);
  const back = { label: `Bank reconciliation, ${r.label}`,
    href: periodHref(p.period) };
  const e = r.result.exceptions.find((x) => x.id === p.id);
  if (e === undefined || r.loaded === null) {
    return <NotFound what="exception" back={back} />;
  }
  const line = r.statement.lines.find((l) => l.id === e.lineIds[0]);
  const item = data.recon.expected(p.period).find((x) => x.id === e.itemId);
  const done = e.resolution;
  const history = [
    { when: dayMonth(r.loaded.on, lang), what: `${whoIs(data, r.loaded.by)} ` +
      `loaded ${r.loaded.file}; the exception was found.` },
    ...(done === null ? [] : [{ when: dayMonth(done.on, lang),
      what: done.auto !== undefined
        ? `Settled by a rule: ${data.recon.resolutionWord[done.kind]}.`
        : `${data.recon.resolutionWord[done.kind]} by ` +
          `${whoIs(data, done.by)}.` }]),
  ];
  return (
    <RecordTabs title={e.title} lede={mask(e.why)} back={back}
      avatar={item?.employeeId == null ? undefined
        : { id: item.employeeId, name: item.name }}
      status={done === null ? { word: "Open", tone: "warn" }
        : { word: data.recon.resolutionWord[done.kind], tone: "done" }}
      stats={[{ label: "Difference", value: <Money value={e.difference}
        size="lg" signed /> },
      { label: "Kind", value: data.recon.classWord[e.klass] }]}
      next={done === null ? mask(e.proposal.reason)
        : "Settled. It can be reopened until the month is signed off."}
      actions={<Actions e={e} period={p.period} />}
      history={history}
      tabs={[{ id: "details", label: "Details", render: () => (
        <div className={s.stack}>
          <KeyValues items={[
            { label: "What it is", value: data.recon.classWord[e.klass] },
            { label: "Since", value: dayMonth(e.since, lang) },
            { label: "Suggested fix", value: e.proposal.label },
            ...(line === undefined ? [] : [
              { label: "Bank line", value: `${line.narrative}, ` +
                `${dayMonth(line.date, lang)}` },
              { label: "Bank reference", value: line.reference },
              ...(line.iban === null ? [] : [{ label: "Account",
                value: data.recon.maskIban(line.iban) }]),
            ]),
            ...(item === undefined ? [] : [
              { label: "Payroll", value: `${item.name}, ${item.source}` },
              { label: "Expected", value: <Money value={item.amount} /> },
            ]),
          ]} />
          <MatchByHand e={e} period={p.period} />
          <Draft key={e.id + String(done === null)} e={e}
            period={p.period} />
          <p className={s.note}>Re-issuing uses the same bank details
            check as <a href={hrefOf("pay-run", "fix")}>the pay run's
              Fix step</a>.</p>
        </div>
      ) }]} />
  );
}
