import { useState } from "react";
import { hrefOf } from "../demo/route";
import { itemHref } from "../item/href";
import { buttonClass } from "../ui/Button";
import { formatMonth } from "../i18n/format";
import { whyNotSign, whyNotUndo, CHAINS } from "../payrun/flow/chain";
import { ChainList, type ChainRow } from "../payrun/flow/ChainList";
import b from "../ui/button.module.css";
import { DownloadDoc } from "../ui/DownloadDoc";
import { useToast } from "../ui/Toast";
import { fils } from "@payroll/engine";
import { Amt, NotPayroll, Page, Status } from "./bits";
import { Card, SectionHeader } from "../ui/kit";
import v from "./view.module.css";
import { stateOf, type OtherPayment } from "./model";
import type { Other } from "./useOther";
import s from "./otherpay.module.css";

function rowsOf(o: Other, x: OtherPayment): ChainRow[] {
  const { say, who, day } = o;
  const seats = CHAINS[x.chain];
  const next = x.signs.findIndex((y) => y === null);
  return seats.map((seat, i) => {
    const sg = x.signs[i] ?? null;
    const last = x.signs.reduce((n, y, k) => y === null ? n : k, -1);
    const undo = sg !== null && o.me === sg.by && i === last &&
      x.paid === null && x.declined === null &&
      whyNotUndo(x.signs, i, o.me, false) === null;
    const declinedHere = x.declined !== null && x.declined.step === i;
    return { key: `${i}`, state: declinedHere ? "bad" : sg !== null ? "done"
      : i === next && x.declined === null ? "now" : "later",
    label: sg !== null ? say(`row.${seat}.done`) : declinedHere
      ? say("row.declined") : say(`row.${seat}.wait`),
    who: sg === null ? "" : who(sg.by), role: sg === null ? ""
      : o.data.employee(sg.by).role[o.lang],
    when: sg === null ? "" : day(sg.on),
    extra: undo ? (
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => o.act({ type: "op-undo", id: x.id, by: o.me })}>
        {say("act.undo")}</button>) : declinedHere ? (
      <p className={v.muted}>{x.declined?.reason}</p>) : undefined };
  });
}

/** One Other payment: what it is, its chain, what the seat may do. */
export function OtherPage(p: { o: Other; id: string }) {
  const { o } = p;
  const { say, state, me, seat, lang } = o;
  const toast = useToast();
  const x = state.otherPay.items.find((y) => y.id === p.id);
  const [reason, setReason] = useState("");
  const [ref, setRef] = useState("");
  if (x === undefined) {
    return (
      <Page title={say("na.title")}>
        <p className={s.note}>{say("page.missing")}</p>
        <a href={hrefOf("otherpay")}>{say("page.back")}</a>
      </Page>
    );
  }
  const st = stateOf(x);
  const n = x.signs.findIndex((y) => y === null);
  const why = st === "waiting" ? whyNotSign(x.chain, x.signs, n, me, seat)
    : "not-next";
  const mayStep = why === null && st === "waiting";
  const isFinal = n === x.signs.length - 1;
  return (
    <Page title={`${x.id}: ${say(`type.${x.type}`)}`}
      up={say("list.title")} state={{ word: say(`st.${st}`),
        tone: st === "declined" ? "danger" : st === "paid" ? "success"
          : st === "waiting" ? "warning" : "neutral" }}>
      <Card pad="md" informational>
        <p className={v.rowActions}>
          <NotPayroll say={say} /> <Status state={st} say={say} /></p>
        <p className={v.honest}>{say("page.not")}</p>
      </Card>
      <Card pad="md" informational>
      <dl className={v.where}>
        <dt>{say("page.payee")}</dt><dd>{o.payee(x.payee)}</dd>
        <dt>{say("page.amount")}</dt><dd><Amt n={x.amount} /></dd>
        <dt>{say("page.note")}</dt><dd>{x.note}</dd>
        {x.type === "rectification" && (
          <>
            <dt>{say("page.rect")}</dt>
            <dd>{say("page.rectOf", { month: formatMonth(
              x.runMonth ?? "", lang), why: say(`rect.${x.rect ?? "pay-error"
            }`) })}{x.line !== null ? ` (${say("page.line", { n: x.line
            })})` : ""}</dd>
          </>
        )}
        {x.paid !== null && (
          <>
            <dt>{say("page.paid")}</dt>
            <dd>{say("page.paidBy", { name: o.who(x.paid.by),
              date: o.day(x.paid.on), ref: x.paid.ref })}</dd>
          </>
        )}
      </dl>
      </Card>
      <DownloadDoc menu={false} label={say("page.pdf")}
        doc={() => ({ kind: "statement",
          title: `${x.id}: ${say(`type.${x.type}`)}, ${say("not.payroll")}`,
          subtitle: say("page.not"),
          sections: [{ kvs: [
            [say("page.payee"), o.payee(x.payee)],
            [say("page.amount"), { fils: fils(BigInt(x.amount)) }],
            [say("page.note"), x.note],
            [say("not.payroll"), say(`st.${st}`)]] }] })} />
      <Card as="section" labelledBy="ot-chain" pad="md" container>
        <SectionHeader level={2} id="ot-chain" title={say("page.chain")} />
        <ChainList label={say("page.chain")} rows={rowsOf(o, x)} />
      </Card>
      <p><a className={buttonClass("quiet")}
        href={itemHref("other-payment", x.id)}>{say("page.item")}</a></p>
      <div className={v.actions}>
        {st === "draft" && seat === "hr" && (
          <>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => {
                o.act({ type: "op-send", id: x.id, by: me,
                  on: o.stamp() });
                toast.show(say("toast.sent"));
              }}>{say("act.send")}</button>
            <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("otherpay", x.id, "edit")}>
              {say("act.edit")}</a>
          </>
        )}
        {mayStep && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => {
              o.act({ type: "op-sign", id: x.id, by: me, on: o.stamp() });
              toast.show(say(isFinal ? "toast.signed" : "toast.checked"));
            }}>{say(isFinal ? "act.signOff" : "act.check")}</button>
        )}
      </div>
      {mayStep && (
        <Card pad="md" container>
        <div className={v.form}>
          <label className={v.field}>{say("act.declineWhy")}
            <input value={reason} maxLength={300}
              onChange={(e) => setReason(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={reason.trim().length < 3} onClick={() => {
              o.act({ type: "op-decline", id: x.id, by: me,
                on: o.stamp(), reason });
              toast.show(say("toast.declined"));
            }}>{say("act.decline")}</button>
        </div>
        </Card>
      )}
      {why !== null && st === "waiting" && (
        <p className={v.muted}>{say(`why.${why}`)}</p>)}
      {st === "signed-off" && (seat === "hr" || seat === "finance") && (
        <Card pad="md" container>
        <div className={v.form}>
          <p className={v.muted}>{say("page.payNote")}</p>
          <label className={v.field}>{say("page.ref")}
            <input value={ref} maxLength={80} dir="ltr"
              onChange={(e) => setRef(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={ref.trim().length < 2} onClick={() => {
              o.act({ type: "op-paid", id: x.id, by: me, on: o.stamp(),
                ref });
              toast.show(say("toast.paid"));
            }}>{say("act.paid")}</button>
        </div>
        </Card>
      )}
      {o.names && (st === "signed-off" || st === "paid") && (
        <p className={v.muted}>
          <a href={hrefOf("ledger", "journals")}>{say("page.ledger")}</a>
        </p>)}
      <p><a href={hrefOf("otherpay")}>{say("page.back")}</a></p>
    </Page>
  );
}
