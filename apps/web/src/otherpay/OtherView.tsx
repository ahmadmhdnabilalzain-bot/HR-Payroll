import { useState } from "react";
import { hrefOf } from "../demo/route";
import { itemHref } from "../item/href";
import type { ViewProps } from "../kernel/ui";
import { enabled } from "../tenant/modules";
import { useToast } from "../ui/Toast";
import { EARLIER } from "./earlier";
import { bonusRunRows, type BonusRunRow } from "./runs";
import { Amt, NotPayroll, Page, Status } from "./bits";
import { OtherForm } from "./OtherForm";
import { OtherPage } from "./OtherPage";
import { stateOf, waitingSeat } from "./model";
import { useOther, type Other } from "./useOther";
import { waitingFor } from "./work";
import { buttonClass } from "../ui/Button";
import b from "../ui/button.module.css";
import { Empty } from "../ui/templates";
import s from "./otherpay.module.css";

/**
 * The bonus runs, commission statements and leaver settlements keep
 * their own screens, because they carry their own figures; this page
 * lists them under their type and links there, read only. Nothing here
 * moves their numbers.
 */
function Elsewhere(p: { o: Other }) {
  const { say, state } = p.o;
  const rows: [string, string, string][] = [
    [say("type.bonus"), hrefOf("pay-run", "bonus"),
      say("els.count", { n: state.bonusRuns.length })],
    // A company without the module is not shown a link to its wall.
    ...(enabled("sales-commission") ? [[say("type.commission"),
      hrefOf("pay-run", "commission"), ""] as [string, string, string]]
      : []),
    [say("type.settlement"), hrefOf("pay-run", "settlements"), ""],
    [say("type.leaveAdvance"), hrefOf("leaveadv"),
      say("els.leaveAdv", { n: state.leaveAdv.items.length })],
  ];
  return (
    <>
      <h2 className={s.h2}>{say("els.title")}</h2>
      <p className={s.muted}>{say("els.sub")}</p>
      <ul className={s.rows}>
        {rows.map(([label, href, note]) => (
          <li key={label} className={s.row}>
            <span className={s.rowMain}>
              <a href={href}>{label}</a>
              <span className={s.muted}>{note}</span>
            </span>
            <span className={s.rowSide}><NotPayroll say={say} /></span>
          </li>))}
      </ul>
    </>
  );
}

/** Payments paid or declined earlier, read only, for the record. */
function EarlierList(p: { o: Other }) {
  const { say } = p.o;
  return (
    <>
      <h2 className={s.h2}>{say("earlier.title")}</h2>
      <p className={s.muted}>{say("earlier.sub")}</p>
      <ul className={s.rows}>
        {EARLIER.map((x) => (
          <li key={x.id} className={s.row}>
            <span className={s.rowMain}>
              <span>{say(`type.${x.type}`)}: {say(x.note)}</span>
              <span className={s.muted}>{p.o.payee(x.payee)}</span>
              <span className={s.muted}>{x.state === "paid"
                ? say("earlier.paid", { date: p.o.day(x.on),
                  ref: x.ref ?? "" })
                : say("earlier.declined", { date: p.o.day(x.on),
                  why: say(x.why ?? "earlier.w6") })}</span>
            </span>
            <span className={s.rowSide}>
              <Amt n={x.amount} />
              <Status state={x.state} say={say} />
              <NotPayroll say={say} />
            </span>
          </li>))}
      </ul>
    </>
  );
}

/** One signed-off bonus run, as an Other payment of type bonus. */
function RunLine(p: { o: Other; row: BonusRunRow }) {
  const { o, row } = p;
  const { say, seat, me } = o;
  const toast = useToast();
  const [ref, setRef] = useState("");
  const mayPay = (seat === "hr" || seat === "finance") && row.paid === null;
  return (
    <li className={s.row}>
      <span className={s.rowMain}>
        <a href={hrefOf("pay-run", "bonus", row.id)}>
          {say("type.bonus")}: {row.label}</a>
        {row.paid !== null && (
          <span className={s.muted}>{say("page.paidBy", {
            name: o.who(row.paid.by), date: o.day(row.paid.on),
            ref: row.paid.ref })}</span>)}
        {mayPay && (
          <span className={s.form}>
            <label className={s.field}>{say("page.ref")}
              <input value={ref} maxLength={80} dir="ltr"
                onChange={(e) => setRef(e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={ref.trim().length < 2} onClick={() => {
                o.act({ type: "op-paid", id: row.id, by: me,
                  on: o.stamp(), ref });
                toast.show(say("toast.paid"));
              }}>{say("act.paid")}</button>
          </span>)}
      </span>
      <span className={s.rowSide}>
        <Amt n={Number(row.net)} />
        <Status state={row.paid === null ? "signed-off" : "paid"}
          say={say} />
        <NotPayroll say={say} />
      </span>
    </li>
  );
}

function List(p: { o: Other }) {
  const { o } = p;
  const { say, state, seat, me } = o;
  const mine = new Set(waitingFor(state, me).map((x) => x.id));
  const items = [...state.otherPay.items].reverse();
  const runs = bonusRunRows(state);
  return (
    <Page title={say("list.title")} state={mine.size > 0
      ? { word: say("list.state", { n: mine.size }), tone: "warning" }
      : { word: say("list.clear") }}
      actions={seat === "hr" ? (
        <a className={buttonClass("primary")}
          href={hrefOf("otherpay", "new")}>{say("act.new")}</a>) : undefined}>
      <p className={s.honest}>{say("list.honest")}</p>
      {runs.length > 0 && (
        <ul className={s.rows}>
          {runs.map((r) => <RunLine key={r.id} o={o} row={r} />)}
        </ul>)}
      {items.length === 0 && runs.length === 0
        ? <Empty title={say("list.none")} />
        : items.length === 0 ? null : (
        <ul className={s.rows}>
          {items.map((x) => (
            <li key={x.id} className={s.row}>
              <span className={s.rowMain}>
                <a href={hrefOf("otherpay", x.id)}>
                  {x.id}: {say(`type.${x.type}`)}</a>
                <span className={s.muted}>{o.payee(x.payee)}</span>
                <a className={s.itemLink}
                  href={itemHref("other-payment", x.id)}>
                  {say("page.item")}</a>
                <span className={s.muted}>
                  {waitingSeat(x) === null ? "" : say("list.waits",
                    { who: say(`seat.${waitingSeat(x) ?? "hr"}`) })}
                  {mine.has(x.id) ? ` ${say("list.you")}` : ""}</span>
              </span>
              <span className={s.rowSide}>
                <Amt n={x.amount} />
                <Status state={stateOf(x)} say={say} />
                <NotPayroll say={say} />
              </span>
            </li>))}
        </ul>
      )}
      <EarlierList o={o} />
      {o.names && <Elsewhere o={o} />}
    </Page>
  );
}

/** `#/otherpay/...`: the list, the form, one payment. It guards the seat. */
export function OtherView(p: ViewProps) {
  const o = useOther();
  const [a, c] = p.rest;
  if (!o.allowed) {
    return (
      <Page title={o.say("na.title")}>
        <p className={s.note}>{o.say("na.body")}</p>
      </Page>
    );
  }
  if (a === undefined || a === "") return <List o={o} />;
  if (a === "new") return <OtherForm o={o} id="" />;
  if (c === "edit") return <OtherForm o={o} id={a} />;
  return <OtherPage o={o} id={a} />;
}
