import { useState } from "react";
import { fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { parseAmountInput } from "../i18n/amount-input";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { amountsHidden, MONEY_MASK } from "../ui/mask";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import { fileSplits, payslipSplit } from "./file";
import type { AcctRequest } from "./state";
import { splitProblems, type BankAccount, type Share,
  type SplitInput } from "./rules";
import s from "./acct-split.module.css";
import { problemOf, wordOf } from "./words";
import { Empty } from "../ui/templates/Empty";
import { enabled, moduleTitle } from "../tenant/modules";
import { NotOn } from "../tenant/NotOn";
import { featureOn } from "../feature-switch/mirror";

const MODULE = "acct-split";
/** The module's own "not on" page when the company has it off. */
const notOn = () => <NotOn title={moduleTitle(MODULE)} />;

/**
 * Pay to several accounts (ROW 3). Two routes. `#/acct-split` is the HR
 * view (HR and the General manager): the setting, the queue of requests
 * and the salary file lines. `#/acct-split-me` is the employee view: ask
 * for a split and see their own payslip lines. Off means no form at all.
 */
export function AcctSplitHr(_p: ViewProps) {
  const { state } = useDemo();
  if (!enabled(MODULE) || !featureOn("acct-split")) return notOn();
  if (state.role === "hr" || state.role === "gm") return <Hr />;
  return <Outside />;
}

export function AcctSplitEmployee(_p: ViewProps) {
  const { state } = useDemo();
  if (!enabled(MODULE) || !featureOn("acct-split")) return notOn();
  if (state.role === "employee") return <Employee />;
  return <Outside />;
}

function Outside() {
  const { lang } = useLocale();
  return <p className={s.muted}>{wordOf("outside", lang)}</p>;
}

interface Draft { label: string; holder: string; bank: string;
  iban: string; routing: string; kind: "fixed" | "percent"; amount: string }

const blank = (): Draft => ({ label: "", holder: "", bank: "", iban: "",
  routing: "", kind: "fixed", amount: "" });

const bankOf = (id: string, d: Draft): BankAccount => ({ id,
  label: d.label.trim(), holderName: d.holder.trim(),
  bankName: d.bank.trim(), iban: d.iban.trim().toUpperCase(),
  routingCode: d.routing.trim() });

/** The share as typed. A bad amount becomes a fault the page shows. */
function shareOf(d: Draft): Share {
  if (d.kind === "fixed") {
    try {
      return { kind: "fixed", amount: parseAmountInput(d.amount) };
    } catch {
      return { kind: "fixed", amount: fils(0n) };
    }
  }
  const m = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(d.amount.trim());
  if (m === null) return { kind: "percent", basisPoints: 0n };
  const bp = BigInt(m[1] ?? "0") * 100n +
    BigInt((m[2] ?? "").padEnd(2, "0"));
  return { kind: "percent", basisPoints: bp };
}

function Employee() {
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, "employee");
  const slip = data.people.payslip(me);
  const [main, setMain] = useState<Draft>(blank());
  const [extras, setExtras] = useState<Draft[]>([blank()]);
  const [tried, setTried] = useState(false);
  const on = data.people.asOf;
  const runMonth = data.headline().runMonth;
  const net = slip?.netFils ?? fils(0n);
  const hidden = amountsHidden(state);
  const input: SplitInput = { main: bankOf("main", main),
    extras: extras.map((d, i) => ({ ...bankOf(`x${i}`, d),
      share: shareOf(d) })), reason: "" };
  const problems = splitProblems(input, net);
  const mine = state.acctSplit.requests.filter((r) =>
    r.employeeId === me);
  const own = payslipSplit(state.acctSplit, me, runMonth, net);
  const setExtra = (i: number, patch: Partial<Draft>) =>
    setExtras((xs) => xs.map((x, j) => j === i ? { ...x, ...patch } : x));
  const field = (label: string, value: string, set: (v: string) => void,
    id: string, ro = false) => (
    <label className={s.field}>
      <span>{label}</span>
      <input id={id} className={s.input} value={value} readOnly={ro}
        onChange={(e) => set(e.target.value)} />
    </label>);

  if (!state.acctSplit.enabled) {
    return (
      <div className={s.frame}>
        <PageHead title={wordOf("title", lang)} lede={wordOf("lede", lang)} />
        <Empty title={wordOf("off", lang)} compact />
      </div>
    );
  }
  return (
    <div className={s.frame}>
      <PageHead title={wordOf("title", lang)} lede={wordOf("lede", lang)} />
      {slip === null ? <p className={s.muted}>{wordOf("noSlip", lang)}</p> : (
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (problems.length > 0) return;
          dispatch({ type: "acct-split-request", id: nextId(state),
            employeeId: me, input, net, by: me, on });
          setMain(blank());
          setExtras([blank()]);
          setTried(false);
          toast.show(wordOf("submitted", lang));
        }}>
          <h2 className={s.h2}>{wordOf("mainTitle", lang)}</h2>
          {field(wordOf("label", lang), main.label,
            (v) => setMain({ ...main, label: v }), "main-label")}
          {field(wordOf("holder", lang), main.holder,
            (v) => setMain({ ...main, holder: v }), "main-holder")}
          {field(wordOf("bank", lang), main.bank,
            (v) => setMain({ ...main, bank: v }), "main-bank")}
          {field(wordOf("iban", lang), main.iban,
            (v) => setMain({ ...main, iban: v }), "main-iban")}
          {field(wordOf("routing", lang), main.routing,
            (v) => setMain({ ...main, routing: v }), "main-routing")}
          {extras.map((d, i) => (
            <fieldset key={i} className={s.form}>
              <legend className={s.h2}>{wordOf("extraTitle", lang)}
                {" "}{i + 1}</legend>
              {field(wordOf("label", lang), d.label,
                (v) => setExtra(i, { label: v }), `x${i}-label`)}
              {field(wordOf("holder", lang), d.holder,
                (v) => setExtra(i, { holder: v }), `x${i}-holder`)}
              {field(wordOf("bank", lang), d.bank,
                (v) => setExtra(i, { bank: v }), `x${i}-bank`)}
              {field(wordOf("iban", lang), d.iban,
                (v) => setExtra(i, { iban: v }), `x${i}-iban`)}
              {field(wordOf("routing", lang), d.routing,
                (v) => setExtra(i, { routing: v }), `x${i}-routing`)}
              <label className={s.field}>
                <span>{wordOf("kind", lang)}</span>
                <select className={s.input} value={d.kind}
                  onChange={(e) => setExtra(i, { kind:
                    e.target.value as "fixed" | "percent" })}>
                  <option value="fixed">{wordOf("kindFixed", lang)}</option>
                  <option value="percent">
                    {wordOf("kindPercent", lang)}</option>
                </select>
              </label>
              {field(d.kind === "fixed" ? wordOf("amount", lang)
                : wordOf("percent", lang),
              hidden && d.kind === "fixed" ? MONEY_MASK : d.amount,
              (v) => setExtra(i, { amount: v }), `x${i}-amount`,
              hidden && d.kind === "fixed")}
              {extras.length > 1 && (
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => setExtras(extras.filter((_, j) =>
                    j !== i))}>{wordOf("removeExtra", lang)}</button>)}
            </fieldset>))}
          {extras.length < 4 && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setExtras([...extras, blank()])}>
              {wordOf("addExtra", lang)}</button>)}
          {tried && problems.map((p, i) => (
            <p key={i} className={s.problem} role="alert">
              {problemOf(p.code, lang)}</p>))}
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {wordOf("submit", lang)}</button>
        </form>
      )}
      <h2 className={s.h2}>{wordOf("queueTitle", lang)}</h2>
      {mine.length === 0 ? <p className={s.muted}>
        {wordOf("empty", lang)}</p> : (
        <ul className={s.list}>
          {mine.map((r) => <li key={r.id}>
            {wordOf(`s.${r.status}` as "s.in-force", lang)}</li>)}
        </ul>)}
      {own !== null && "lines" in own && (
        <section aria-label={wordOf("payslipTitle", lang)}>
          <h2 className={s.h2}>{wordOf("payslipTitle", lang)}</h2>
          <dl className={s.sums}>
            {own.lines.map((l) => (
              <div key={l.accountId}>
                <dt>{l.main ? wordOf("payslipMain", lang) : l.label}
                  {l.bankName === "" ? "" : ` · ${l.bankName} ` +
                    `…${l.last4}`}</dt>
                <dd><Money value={l.amount} size="md" tween={false} /></dd>
              </div>))}
          </dl>
          <p className={s.muted}>{wordOf("whyFigure", lang)}</p>
        </section>)}
      {own !== null && "refused" in own && (
        <p className={s.problem}>{wordOf("refused", lang)}</p>)}
    </div>
  );
}

function nextId(state: { acctSplit: { requests: readonly AcctRequest[] } }) {
  return state.acctSplit.requests.reduce((m, r) => Math.max(m, r.id), 0) + 1;
}

function Hr() {
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const by = personFor(data, state.role);
  const on = data.people.asOf;
  const current = data.headline().runMonth;
  const [months, setMonths] = useState<Record<number, string>>({});
  const name = (id: string) => data.employee(id).name[lang];
  const enabled = state.acctSplit.enabled;
  let fileLines: ReturnType<typeof fileSplits> | "refused" = {};
  try {
    fileLines = fileSplits(state.acctSplit, current,
      (id) => data.people.payslip(id)?.netFils);
  } catch {
    fileLines = "refused";
  }
  return (
    <div className={s.frame}>
      <PageHead title={wordOf("title", lang)} lede={wordOf("lede", lang)} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        dispatch({ type: "acct-split-setting", enabled: !enabled, by, on });
        toast.show(wordOf("settingSaved", lang));
      }}>
        <h2 className={s.h2}>{wordOf("settingTitle", lang)}</h2>
        <p>{enabled ? wordOf("settingOn", lang) : wordOf("settingOff", lang)}
        </p>
        {state.role === "hr" && (
          <button type="submit" className={`${b.btn} ${b.secondary}`}>
            {enabled ? wordOf("turnOff", lang)
              : wordOf("turnOn", lang)}
          </button>)}
      </form>
      <h2 className={s.h2}>{wordOf("queueTitle", lang)}</h2>
      {state.acctSplit.requests.length === 0 ? (
        <Empty title={wordOf("empty", lang)} compact />) : (
        <ul className={s.list}>
          {state.acctSplit.requests.map((r) => {
            const canHr = r.status === "waiting-hr" && by !== r.requestedBy;
            const canSecond = r.status === "waiting-second" &&
              by !== r.requestedBy && by !== r.hrBy;
            const canDecline = (r.status === "waiting-hr" ||
              r.status === "waiting-second") && by !== r.requestedBy;
            const m = months[r.id] ?? current;
            return (
              <li key={r.id} className={s.card}>
                <strong>{name(r.employeeId)}</strong>
                <span className={s.muted}>{wordOf("status", lang)}: {
                  wordOf(`s.${r.status}` as "s.in-force", lang)}</span>
                {r.status === "waiting-second" && (
                  <p className={s.muted}>{wordOf("heldNote", lang)}</p>)}
                {canHr && (
                  <label className={s.field}>
                    <span>{wordOf("effective", lang)}</span>
                    <input className={s.input} value={m}
                      onChange={(e) => setMonths({ ...months,
                        [r.id]: e.target.value })} />
                  </label>)}
                {canHr && (
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    onClick={() => dispatch({ type: "acct-split-hr",
                      id: r.id, by, on, effectiveMonth: m, current })}>
                    {wordOf("hrSignOff", lang)}</button>)}
                {canSecond && (
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    onClick={() => dispatch({ type: "acct-split-second",
                      id: r.id, by, on })}>
                    {wordOf("secondSignOff", lang)}</button>)}
                {canDecline && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => dispatch({ type: "acct-split-decline",
                      id: r.id, by, on })}>
                    {wordOf("decline", lang)}</button>)}
              </li>);
          })}
        </ul>)}
      <h2 className={s.h2}>{wordOf("fileTitle", lang)}</h2>
      {fileLines === "refused" ? (
        <p className={s.problem}>{wordOf("refused", lang)}</p>) : (
        <ul className={s.list}>
          {Object.entries(fileLines).flatMap(([id, ls]) => ls.map((l) => (
            <li key={`${id}-${l.account}`}>
              {name(id)} · {l.routingCode} · …{l.account.slice(-4)}
              {" "}<Money value={l.amount} size="md" tween={false} />
            </li>)))}
        </ul>)}
      <p className={s.muted}>{wordOf("whyFigure", lang)}</p>
    </div>
  );
}
