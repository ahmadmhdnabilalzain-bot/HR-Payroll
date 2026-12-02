import { useState } from "react";
import { Explainable } from "../components/explain";
import { usePay } from "../pay/load";
import { parseAmountInput } from "../i18n/amount-input";
import { useToast } from "../ui/Toast";
import { Card, SectionHeader } from "../ui/kit";
import { Amt, AmountInput, NotPayroll, Page, Status } from "./bits";
import { balanceExplain } from "./explain";
import {
  balanceOf,
  leaversOf,
  owedOf,
  type Balance,
  type Leaver,
} from "./facts";
import {
  isAmount,
  paymentsOf,
  runOf,
  runState,
  type BulkExitSlice,
} from "./model";
import type { Bulk } from "./useBulk";
import b from "../ui/button.module.css";
import s from "./bulk.module.css";

/** Whole fils from what a person typed; null when it is not one. */
export function filsTyped(text: string): number | null {
  try {
    const n = Number(parseAmountInput(text));
    return isAmount(n) ? n : null;
  } catch {
    return null;
  }
}

/** Why a payment at exit cannot be recorded, or null. */
export function whyNotPay(who: (Leaver & Balance) | undefined,
  amount: number | null, ref: string): string | null {
  if (who === undefined) return "why.who";
  if (amount === null) return "why.amount";
  if (BigInt(amount) > who.value.balance) return "why.over";
  return ref.trim().length < 2 ? "why.ref" : null;
}

/** The working of one leaver's balance, for the drawer. */
export function explainFor(o: Bulk, l: Leaver & Balance) {
  const b2: BulkExitSlice["bulkExit"] = o.state.bulkExit;
  const run = runOf(b2, l.employeeId);
  const ran = run !== undefined && runState(run) === "paid"
    ? run.lines.filter((x) => x.employeeId === l.employeeId)
      .map((x) => x.amount) : [];
  return balanceExplain(l, o.name(l.employeeId),
    paymentsOf(b2, l.employeeId), ran, o.say);
}

function RecordPay(p: { o: Bulk }) {
  const { o } = p;
  const toast = useToast();
  const [who, setWho] = useState("");
  const [amt, setAmt] = useState("");
  const [ref, setRef] = useState("");
  const [why, setWhy] = useState<string | null>(null);
  const open = leaversOf(o.company, o.state)
    .map((l) => ({ ...l, ...balanceOf(o.state, l) }))
    .filter((l) => l.value.state === "due" &&
      runOf(o.state.bulkExit, l.employeeId) === undefined);
  const save = (): void => {
    const pick = open.find((l) => l.employeeId === who);
    const n = filsTyped(amt);
    const no = whyNotPay(pick, n, ref);
    setWhy(no);
    if (no !== null || n === null) return;
    o.act({ type: "bx-pay", employeeId: who, amount: n, ref, by: o.me,
      on: o.stamp() });
    toast.show(o.say("toast.payment"));
    setAmt("");
    setRef("");
    setWho("");
  };
  return (
    <Card as="section" labelledBy="rs-record" pad="md">
      <SectionHeader level={2} id="rs-record" title={o.say("rs.record")} />
      <div className={s.form}>
      <p className={s.muted}>{o.say("rs.recordSub")}</p>
      <label className={s.field}>{o.say("rs.who")}
        <select value={who} onChange={(e) => setWho(e.target.value)}>
          <option value="">{o.say("rs.pickWho")}</option>
          {open.map((l) => <option key={l.employeeId} value={l.employeeId}>
            {o.name(l.employeeId)}</option>)}
        </select></label>
      <div className={s.grid2}>
        <AmountInput label={o.say("rs.amount")} value={amt}
          onChange={setAmt} />
        <label className={s.field}>{o.say("rs.ref")}
          <input value={ref} maxLength={80} dir="ltr"
            onChange={(e) => setRef(e.target.value)} /></label>
      </div>
      {why !== null && <p className={s.error} role="alert">
        {o.say(why)}</p>}
      <p><button type="button" className={`${b.btn} ${b.primary}`}
        onClick={save}>{o.say("rs.save")}</button></p>
      </div>
    </Card>
  );
}

function Payments(p: { o: Bulk }) {
  const { o } = p;
  const toast = useToast();
  const b2 = o.state.bulkExit;
  const list = b2.payments.filter((x) => x.undone === null);
  return (
    <Card as="section" labelledBy="rs-payments" pad="md"
      informational={list.length === 0}>
      <SectionHeader level={2} id="rs-payments"
        title={o.say("rs.payments")} />
      {list.length === 0 ? <p className={s.muted}>
        {o.say("rs.noPayments")}</p> : (
        <Card container pad="none" variant="flat">
        <ul className={s.rows}>
          {list.map((x) => (
            <li key={x.id} className={s.row}>
              <span className={s.rowMain}>
                <a href={`#/people/${x.employeeId}`}>
                  {o.name(x.employeeId)}</a>
                <span className={s.muted}>{o.say("rs.payLine", {
                  id: x.id, who: o.name(x.made.by), date: o.day(x.made.on),
                  ref: x.ref })}</span>
              </span>
              <span className={s.rowSide}>
                <Amt n={x.amount} />
                {o.hr && x.made.by === o.me &&
                  runOf(b2, x.employeeId) === undefined && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => {
                      o.act({ type: "bx-pay-undo", id: x.id, by: o.me,
                        on: o.stamp() });
                      toast.show(o.say("toast.payUndone"));
                    }}>{o.say("rs.undoPay")}</button>)}
              </span>
            </li>))}
        </ul>
        </Card>)}
    </Card>
  );
}

function Owed(p: { o: Bulk }) {
  const { o } = p;
  const toast = useToast();
  const [pick, setPick] = useState<string[]>([]);
  const owed = owedOf(o.company, o.state);
  const chosen = owed.filter((x) => pick.includes(x.employeeId));
  const make = (): void => {
    if (chosen.length === 0) return;
    o.act({ type: "bx-run", by: o.me, on: o.stamp(), lines: chosen.map(
      (x) => ({ employeeId: x.employeeId,
        amount: Number(x.value.balance) })) });
    toast.show(o.say("toast.run"));
    setPick([]);
  };
  return (
    <Card as="section" labelledBy="rs-owed" pad="md"
      informational={owed.length === 0}>
      <SectionHeader level={2} id="rs-owed" title={o.say("rs.owed")} />
      {owed.length === 0 ? <p className={s.muted}>{o.say("rs.noOwed")}</p>
        : (
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr>
              {o.hr && <th scope="col">{o.say("col.pick")}</th>}
              <th scope="col">{o.say("col.person")}</th>
              {["due", "paid", "balance"].map((k) => <th key={k}
                scope="col" className={s.num}>{o.say(`col.${k}`)}</th>)}
            </tr></thead>
            <tbody>
              {owed.map((x) => (
                <tr key={x.employeeId}>
                  {o.hr && <td><input type="checkbox"
                    aria-label={o.name(x.employeeId)}
                    checked={pick.includes(x.employeeId)}
                    onChange={(e) => setPick(e.target.checked
                      ? [...pick, x.employeeId]
                      : pick.filter((y) => y !== x.employeeId))} /></td>}
                  <td><a href={`#/people/${x.employeeId}`}>
                    {o.name(x.employeeId)}</a></td>
                  <td className={s.num}><Amt n={x.value.due} /></td>
                  <td className={s.num}><Amt n={x.value.paid} /></td>
                  <td className={s.num}>
                    <Explainable explanation={explainFor(o, x)}>
                      <Amt n={x.value.balance} /></Explainable></td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
      {o.hr && owed.length > 0 && (
        <p className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={chosen.length === 0} onClick={make}>
            {o.say("rs.make", { n: chosen.length })}</button>
          {chosen.length === 0 &&
            <span className={s.muted}>{o.say("rs.makeNone")}</span>}
          <NotPayroll say={o.say} />
        </p>)}
    </Card>
  );
}

/**
 * Where a leaver's name leads. A settlement link opens only when that
 * settlement is on file; otherwise it opens the person's own page, so
 * no link lands on "No such settlement".
 */
export function leaverHref(l: Leaver,
  onFile: ReadonlySet<string>): string {
  if (l.from !== "settlement") return `#/bulkexit/${l.from}`;
  return onFile.has(l.employeeId)
    ? `#/pay-run/settlements/${l.employeeId}`
    : `#/people/${l.employeeId}`;
}

function Unpaid(p: { o: Bulk }) {
  const { o } = p;
  const pay = usePay();
  const onFile = new Set(pay.settlements.map((x) => x.employeeId));
  const none = leaversOf(o.company, o.state).filter((l) =>
    balanceOf(o.state, l).value.paid === 0n &&
    runOf(o.state.bulkExit, l.employeeId) === undefined);
  if (none.length === 0) return null;
  return (
    <Card as="section" labelledBy="rs-unpaid" pad="md">
      <SectionHeader level={2} id="rs-unpaid" title={o.say("rs.unpaid")} />
      <p className={s.muted}>{o.say("rs.unpaidSub")}</p>
      <Card container pad="none" variant="flat">
      <ul className={s.rows}>
        {none.map((l) => (
          <li key={l.employeeId} className={s.row}>
            <span className={s.rowMain}>
              <a href={leaverHref(l, onFile)}>{o.name(l.employeeId)}</a>
              <span className={s.muted}>{o.day(l.lastDay)}</span>
            </span>
            <span className={s.rowSide}><Amt n={l.due} /></span>
          </li>))}
      </ul>
      </Card>
    </Card>
  );
}

function Runs(p: { o: Bulk }) {
  const { o } = p;
  const list = [...o.state.bulkExit.runs].reverse();
  return (
    <Card as="section" labelledBy="rs-runs" pad="md"
      informational={list.length === 0}>
      <SectionHeader level={2} id="rs-runs" title={o.say("rs.runs")} />
      {list.length === 0 ? <p className={s.muted}>{o.say("rs.noRuns")}</p>
        : (
        <Card container pad="none" variant="flat">
        <ul className={s.rows}>
          {list.map((r) => (
            <li key={r.id} className={s.row}>
              <span className={s.rowMain}>
                <a href={`#/bulkexit/resettle/${r.id}`}>{r.id}</a>
                <span className={s.muted}>{o.say("rs.runLine", {
                  n: r.lines.length, who: o.name(r.made.by),
                  date: o.day(r.made.on) })}</span>
              </span>
              <span className={s.rowSide}>
                <Amt n={r.lines.reduce((n, x) => n + x.amount, 0)} />
                <Status state={runState(r)} say={o.say} />
                <NotPayroll say={o.say} />
              </span>
            </li>))}
        </ul>
        </Card>)}
    </Card>
  );
}

/** `#/bulkexit/resettle`: balances due and the runs that pay them. */
export function ResettlePage(p: { o: Bulk }) {
  const { o } = p;
  return (
    <Page title={o.say("rs.title")}>
      <p className={s.actions}><NotPayroll say={o.say} /></p>
      <Card informational pad="md">
        <p className={s.note}>{o.say("rs.honest")}</p>
      </Card>
      <Owed o={o} />
      <Runs o={o} />
      {o.hr ? <RecordPay o={o} />
        : <p className={s.muted}>{o.say("rs.hrOnly")}</p>}
      <Payments o={o} />
      <Unpaid o={o} />
    </Page>
  );
}
