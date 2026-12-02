import { useState } from "react";
import { hrefOf } from "../demo/route";
import { formatMonth } from "../i18n/format";
import { whyNotSign, whyNotUndo, CHAINS } from "../payrun/flow/chain";
import { ChainList, type ChainRow } from "../payrun/flow/ChainList";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Avatar, Card, SectionHeader, StatTile } from "../ui/kit";
import { Gift, HandCoins, ShieldCheck } from "../ui/kit/icons";
import { useToast } from "../ui/Toast";
import { Amt, Page, Status } from "./bits";
import { stateOf, type LoanAsk } from "./model";
import { useLoan, type Loan } from "./useLoan";
import s from "./loanask.module.css";

function rowsOf(o: Loan, x: LoanAsk): ChainRow[] {
  const { say, who, day } = o;
  const next = x.signs.findIndex((y) => y === null);
  const last = x.signs.reduce((n, y, k) => y === null ? n : k, -1);
  return CHAINS[x.chain].map((seat, i) => {
    const sg = x.signs[i] ?? null;
    const declinedHere = x.declined !== null && x.declined.step === i;
    const undo = sg !== null && o.me === sg.by && i === last &&
      x.paid === null && x.declined === null && x.withdrawn === null &&
      whyNotUndo(x.signs, i, o.me, false) === null;
    return { key: `${i}`, state: declinedHere ? "bad" : sg !== null
      ? "done" : i === next && x.declined === null && x.withdrawn === null
        ? "now" : "later",
    label: sg !== null ? say(`row.${seat}.done`) : declinedHere
      ? say("row.declined") : say(`row.${seat}.wait`),
    who: sg === null ? "" : who(sg.by), role: sg === null ? ""
      : o.data.employee(sg.by).role[o.lang],
    when: sg === null ? "" : day(sg.on),
    extra: undo ? (
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => o.act({ type: "lr-undo", id: x.id, by: o.me })}>
        {say("act.undo")}</button>) : declinedHere ? (
      <p className={s.muted}>{x.declined?.reason}</p>) : undefined };
  });
}

/** What the person who signs or pays may do now, below the facts. */
function Steps(p: { o: Loan; x: LoanAsk }) {
  const { o, x } = p;
  const { say, me, seat } = o;
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [ref, setRef] = useState("");
  const st = stateOf(x);
  const n = x.signs.findIndex((y) => y === null);
  const own = x.employeeId === me;
  const why = st !== "waiting" ? "done" : own ? "own"
    : whyNotSign(x.chain, x.signs, n, me, seat);
  const final = n === x.signs.length - 1;
  const withdraw = own && st === "waiting";
  const note = st === "waiting" && why !== null && why !== "done" &&
    (o.work || own);
  const paid = st === "signed-off" && (seat === "hr" || seat === "finance");
  // Nothing is drawn unless the viewer may act or is told why not.
  if (why !== null && !withdraw && !note && !paid) return null;
  return (
    <Card container pad="md">
      <div className={s.actions}>
        {why === null && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => {
              o.act({ type: "lr-sign", id: x.id, by: me, on: o.stamp() });
              toast.show(say(final ? "toast.signed" : "toast.checked"));
            }}>{say(final ? "act.signOff" : "act.check")}</button>)}
        {withdraw && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              o.act({ type: "lr-withdraw", id: x.id, by: me,
                on: o.stamp() });
              toast.show(say("toast.withdrawn"));
            }}>{say("act.withdraw")}</button>)}
      </div>
      {why === null && (
        <div className={s.form}>
          <label className={s.field}>{say("act.declineWhy")}
            <input value={reason} maxLength={300}
              onChange={(e) => setReason(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={reason.trim().length < 3} onClick={() => {
              o.act({ type: "lr-decline", id: x.id, by: me,
                on: o.stamp(), reason });
              toast.show(say("toast.declined"));
            }}>{say("act.decline")}</button>
        </div>)}
      {note && <p className={s.muted}>{say(`why.${why}`)}</p>}
      {paid && (
        <div className={s.form}>
          <p className={s.muted}>{say("page.payNote")}</p>
          <label className={s.field}>{say("page.ref")}
            <input value={ref} maxLength={80} dir="ltr"
              onChange={(e) => setRef(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={ref.trim().length < 2} onClick={() => {
              o.act({ type: "lr-paid", id: x.id, by: me, on: o.stamp(),
                ref });
              toast.show(say("toast.paid"));
            }}>{say("act.paid")}</button>
        </div>)}
    </Card>
  );
}

/** One loan request: what it is, its chain, what the viewer may do. */
export function LoanRecord(p: { id: string }) {
  const o = useLoan();
  const { say, state, me } = o;
  const x = state.loanAsk.items.find((y) => y.id === p.id);
  if (x === undefined) {
    return (
      <Page title={say("page.title")}>
        <Card informational pad="md">
          <p className={s.note}>{say("page.missing")}</p>
        </Card>
        <p className={s.linkLine}>
          <a href={hrefOf("loanask")}>{say("page.back")}</a></p>
      </Page>
    );
  }
  if (!o.work && x.employeeId !== me) return <Outside />;
  const st = stateOf(x);
  const named = o.person(x.employeeId) === o.who(x.employeeId);
  return (
    <Page title={`${x.id}: ${say("page.title")}`}>
      <div className={s.statusRow}><Status state={st} say={say} /></div>
      <div className={s.tiles}>
        <StatTile flat icon={HandCoins} label={say("page.amount")}
          value={<Amt n={x.amount} size="md" />} />
        <StatTile flat icon={Gift} label={say("page.accrued")}
          value={x.accrued === null ? say("page.notAccrued")
            : <Amt n={x.accrued} size="md" />} />
        <StatTile flat icon={ShieldCheck} label={say("page.limit")}
          value={<Amt n={x.limit} size="md" />} />
      </div>
      <Card container pad="md">
        <dl className={s.facts}>
          <dt>{say("page.person")}</dt>
          <dd className={s.person}>
            {named && <Avatar id={x.employeeId} name={o.who(x.employeeId)}
              size={24} />}
            <span>{o.person(x.employeeId)}</span></dd>
          <dt>{say("page.months")}</dt>
          <dd>{say("page.monthsText", { n: x.months })}</dd>
          <dt>{say("page.first")}</dt>
          <dd>{formatMonth(x.firstMonth, o.lang)}</dd>
          <dt>{say("page.reason")}</dt>
          <dd>{x.reason === "" ? say("page.none2") : x.reason}</dd>
          {x.paid !== null && (
            <>
              <dt>{say("page.paid")}</dt>
              <dd>{say("page.paidBy", { name: o.who(x.paid.by),
                date: o.day(x.paid.on), ref: x.paid.ref })}</dd>
            </>
          )}
        </dl>
        <p className={s.muted}>{st === "signed-off" || st === "paid"
          ? <>{say("page.recovery", { n: x.months,
            month: formatMonth(x.firstMonth, o.lang) })}{" "}
            {o.work && <a href={hrefOf("pay-run")}>{say("page.pay")}</a>}
          </> : say("page.recoveryWait")}</p>
      </Card>
      <Card as="section" labelledBy="lr-chain" container pad="md">
        <SectionHeader level={2} id="lr-chain" title={say("page.chain")} />
        <ChainList label={say("page.chain")} rows={rowsOf(o, x)} />
      </Card>
      <Steps o={o} x={x} />
      <p className={s.linkLine}>
        <a href={hrefOf("loanask")}>{say("page.back")}</a></p>
    </Page>
  );
}
