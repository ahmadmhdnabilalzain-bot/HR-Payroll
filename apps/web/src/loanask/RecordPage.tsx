import { useState } from "react";
import { hrefOf } from "../demo/route";
import { formatMonth } from "../i18n/format";
import { whyNotSign, whyNotUndo, CHAINS } from "../payrun/flow/chain";
import { ChainList, type ChainRow } from "../payrun/flow/ChainList";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Amt, Page, Status } from "./bits";
import { stateOf, type LoanAsk } from "./model";
import { useLoan, type Loan } from "./useLoan";
import { useLocale } from "../i18n/LocaleProvider";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import s from "../otherpay/otherpay.module.css";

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
      <DeclineReason reason={x.declined?.reason ?? null}
        className={s.muted} />) : undefined };
  });
}

/** What the person who signs or pays may do now, below the facts. */
function Steps(p: { o: Loan; x: LoanAsk }) {
  const { o, x } = p;
  const { say, me, seat } = o;
  const toast = useToast();
  const { t } = useLocale();
  const [ref, setRef] = useState("");
  const st = stateOf(x);
  const n = x.signs.findIndex((y) => y === null);
  const own = x.employeeId === me;
  const why = st !== "waiting" ? "done" : own ? "own"
    : whyNotSign(x.chain, x.signs, n, me, seat);
  const final = n === x.signs.length - 1;
  return (
    <>
      <div className={s.actions}>
        {why === null && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => {
              o.act({ type: "lr-sign", id: x.id, by: me, on: o.stamp() });
              toast.show(say(final ? "toast.signed" : "toast.checked"));
            }}>{say(final ? "act.signOff" : "act.check")}</button>)}
        {own && st === "waiting" && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              o.act({ type: "lr-withdraw", id: x.id, by: me,
                on: o.stamp() });
              toast.show(say("toast.withdrawn"));
            }}>{say("act.withdraw")}</button>)}
      </div>
      {why === null && (
        <div className={s.form}>
          <DeclineControl label={say("act.decline")}
            className={`${b.btn} ${b.quiet}`}
            title={t("paydecline.loanTitle")}
            submitLabel={t("paydecline.submit")} onDecline={(reason) => {
              o.act({ type: "lr-decline", id: x.id, by: me,
                on: o.stamp(), reason });
              toast.show(say("toast.declined"));
            }} />
        </div>)}
      {st === "waiting" && why !== null && why !== "done" &&
        (o.work || own) && <p className={s.muted}>{say(`why.${why}`)}</p>}
      {st === "signed-off" && (seat === "hr" || seat === "finance") && (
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
    </>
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
        <p className={s.note}>{say("page.missing")}</p>
        <a href={hrefOf("loanask")}>{say("page.back")}</a>
      </Page>
    );
  }
  if (!o.work && x.employeeId !== me) return <Outside />;
  const st = stateOf(x);
  return (
    <Page title={`${x.id}: ${say("page.title")}`}>
      <p className={s.rowActions}><Status state={st} say={say} /></p>
      <dl className={s.where}>
        <dt>{say("page.person")}</dt><dd>{o.person(x.employeeId)}</dd>
        <dt>{say("page.amount")}</dt><dd><Amt n={x.amount} /></dd>
        <dt>{say("page.months")}</dt>
        <dd>{say("page.monthsText", { n: x.months })}</dd>
        <dt>{say("page.first")}</dt>
        <dd>{formatMonth(x.firstMonth, o.lang)}</dd>
        <dt>{say("page.accrued")}</dt>
        <dd>{x.accrued === null ? say("page.notAccrued")
          : <Amt n={x.accrued} />}</dd>
        <dt>{say("page.limit")}</dt><dd><Amt n={x.limit} /></dd>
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
          {o.work && <a href={hrefOf("pay-run")}>{say("page.pay")}</a>}</>
        : say("page.recoveryWait")}</p>
      <h2 className={s.h2}>{say("page.chain")}</h2>
      <ChainList label={say("page.chain")} rows={rowsOf(o, x)} />
      <Steps o={o} x={x} />
      <p><a href={hrefOf("loanask")}>{say("page.back")}</a></p>
    </Page>
  );
}
