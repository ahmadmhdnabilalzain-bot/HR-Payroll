import { useState } from "react";
import { formatMonth } from "../i18n/format";
import { hrefOf } from "../demo/route";
import { whyNotSign, whyNotUndo, CHAINS } from "../payrun/flow/chain";
import { ChainList, type ChainRow } from "../payrun/flow/ChainList";
import { Outside } from "../shell/Outside";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Amt, NotPayroll, Page, Status } from "./bits";
import { stateOf, type LeaveAdvance } from "./model";
import { useAdv, type Adv } from "./useAdv";
import s from "./leaveadv.module.css";

function rowsOf(o: Adv, x: LeaveAdvance): ChainRow[] {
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
        onClick={() => o.act({ type: "la-undo", id: x.id, by: o.me })}>
        {say("act.undo")}</button>) : declinedHere ? (
      <p className={s.muted}>{x.declined?.reason}</p>) : undefined };
  });
}

/** One leave salary advance: what it is, its chain, what the viewer
 * may do. The payment of it is "Not a payroll". */
export function AdvRecord(p: { id: string }) {
  const o = useAdv();
  const { say, state, me, seat } = o;
  const toast = useToast();
  const x = state.leaveAdv.items.find((y) => y.id === p.id);
  const [reason, setReason] = useState("");
  const [ref, setRef] = useState("");
  if (x === undefined) {
    return (
      <Page title={say("page.title")}>
        <p className={s.muted}>{say("page.missing")}</p>
        <a href={hrefOf("leaveadv")}>{say("page.back")}</a>
      </Page>
    );
  }
  if (!o.work && x.employeeId !== me) return <Outside />;
  const st = stateOf(x);
  const n = x.signs.findIndex((y) => y === null);
  const own = x.employeeId === me;
  const why = st !== "waiting" ? "done" : own ? "own"
    : whyNotSign(x.chain, x.signs, n, me, seat);
  const mayStep = why === null;
  const isFinal = n === x.signs.length - 1;
  return (
    <Page title={`${x.id}: ${say("page.title")}`}>
      <div className={s.chips}><NotPayroll say={say} />
        <Status state={st} say={say} /></div>
      <Card variant="flat" informational pad="md">
        <p className={s.muted}>{say("page.not")}</p>
      </Card>
      <Card pad="md">
        <dl className={s.where}>
          <dt>{say("page.person")}</dt><dd>{o.person(x.employeeId)}</dd>
          <dt>{say("page.amount")}</dt><dd><Amt n={x.amount} /></dd>
          <dt>{say("page.dates")}</dt>
          <dd>{say("page.datesText", { from: o.day(x.from),
            to: o.day(x.to) })}</dd>
          <dt>{say("page.months")}</dt>
          <dd>{say("page.monthsText", { n: x.months })}</dd>
          <dt>{say("page.first")}</dt>
          <dd>{formatMonth(x.firstMonth, o.lang)}</dd>
          <dt>{say("page.cap")}</dt>
          <dd>{x.cap > 0 ? <Amt n={x.cap} /> : say("page.capNone")}</dd>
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
            <a href={hrefOf("pay-run")}>{say("page.pay")}</a></>
          : say("page.recoveryWait")}</p>
      </Card>
      <Card as="section" labelledBy="la-chain" pad="md">
        <SectionHeader level={2} id="la-chain" title={say("page.chain")} />
        <ChainList label={say("page.chain")} rows={rowsOf(o, x)} />
      </Card>
      <div className={s.actions}>
        {mayStep && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => {
              o.act({ type: "la-sign", id: x.id, by: me, on: o.stamp() });
              toast.show(say(isFinal ? "toast.signed" : "toast.checked"));
            }}>{say(isFinal ? "act.signOff" : "act.check")}</button>)}
        {own && st === "waiting" && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              o.act({ type: "la-withdraw", id: x.id, by: me,
                on: o.stamp() });
              toast.show(say("toast.withdrawn"));
            }}>{say("act.withdraw")}</button>)}
      </div>
      {mayStep && (
        <Card variant="flat" pad="md">
          <div className={s.form}>
            <label className={s.field}>{say("act.declineWhy")}
              <input value={reason} maxLength={300}
                onChange={(e) => setReason(e.target.value)} /></label>
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                disabled={reason.trim().length < 3} onClick={() => {
                  o.act({ type: "la-decline", id: x.id, by: me,
                    on: o.stamp(), reason });
                  toast.show(say("toast.declined"));
                }}>{say("act.decline")}</button>
            </div>
          </div>
        </Card>)}
      {st === "waiting" && !mayStep && !own && o.work && why !== null &&
        why !== "done" && <p className={s.muted}>{say(`why.${why}`)}</p>}
      {own && st === "waiting" && <p className={s.muted}>{say("why.own")}
      </p>}
      {st === "signed-off" && (seat === "hr" || seat === "finance") && (
        <Card variant="flat" pad="md">
          <div className={s.form}>
            <p className={s.muted}>{say("page.payNote")}</p>
            <label className={s.field}>{say("page.ref")}
              <input value={ref} maxLength={80} dir="ltr"
                onChange={(e) => setRef(e.target.value)} /></label>
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={ref.trim().length < 2} onClick={() => {
                  o.act({ type: "la-paid", id: x.id, by: me, on: o.stamp(),
                    ref });
                  toast.show(say("toast.paid"));
                }}>{say("act.paid")}</button>
            </div>
          </div>
        </Card>)}
      <p className={s.back}><a href={hrefOf("leaveadv")}>{say("page.back")}
      </a></p>
    </Page>
  );
}
