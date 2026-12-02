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
import { Card, SectionHeader } from "../ui/kit";
import s from "./otherpay.module.css";
import v from "./view.module.css";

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
    <Card as="section" labelledBy="ot-elsewhere" pad="none" container>
      <div className={v.head}>
        <SectionHeader level={2} id="ot-elsewhere" title={say("els.title")} />
        <p className={v.muted}>{say("els.sub")}</p>
      </div>
      <ul className={v.list}>
        {rows.map(([label, href, note]) => (
          <li key={label} className={v.row}>
            <span className={v.rowMain}>
              <a href={href}>{label}</a>
              <span className={v.muted}>{note}</span>
            </span>
            <span className={v.rowSide}><NotPayroll say={say} /></span>
          </li>))}
      </ul>
    </Card>
  );
}

/** Payments paid or declined earlier, read only, for the record. */
function EarlierList(p: { o: Other }) {
  const { say } = p.o;
  return (
    <Card as="section" labelledBy="ot-earlier" pad="none" container>
      <div className={v.head}>
        <SectionHeader level={2} id="ot-earlier"
          title={say("earlier.title")} />
        <p className={v.muted}>{say("earlier.sub")}</p>
      </div>
      <ul className={v.list}>
        {EARLIER.map((x) => (
          <li key={x.id} className={v.row}>
            <span className={v.rowMain}>
              <span>{say(`type.${x.type}`)}: {say(x.note)}</span>
              <span className={v.muted}>{p.o.payee(x.payee)}</span>
              <span className={v.muted}>{x.state === "paid"
                ? say("earlier.paid", { date: p.o.day(x.on),
                  ref: x.ref ?? "" })
                : say("earlier.declined", { date: p.o.day(x.on),
                  why: say(x.why ?? "earlier.w6") })}</span>
            </span>
            <span className={v.rowSide}>
              <Amt n={x.amount} />
              <Status state={x.state} say={say} />
              <NotPayroll say={say} />
            </span>
          </li>))}
      </ul>
    </Card>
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
    <li className={v.row}>
      <span className={v.rowMain}>
        <a href={hrefOf("pay-run", "bonus", row.id)}>
          {say("type.bonus")}: {row.label}</a>
        {row.paid !== null && (
          <span className={v.muted}>{say("page.paidBy", {
            name: o.who(row.paid.by), date: o.day(row.paid.on),
            ref: row.paid.ref })}</span>)}
        {mayPay && (
          <span className={v.form}>
            <label className={v.field}>{say("page.ref")}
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
      <span className={v.rowSide}>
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
      <Card pad="md" informational>
        <p className={v.honest}>{say("list.honest")}</p>
      </Card>
      {runs.length > 0 && (
        <Card pad="none" container>
          <ul className={v.list}>
            {runs.map((r) => <RunLine key={r.id} o={o} row={r} />)}
          </ul>
        </Card>)}
      {items.length === 0 && runs.length === 0
        ? <Empty title={say("list.none")} />
        : items.length === 0 ? null : (
        <Card pad="none" container>
          <ul className={v.list}>
          {items.map((x) => (
            <li key={x.id} className={v.row}>
              <span className={v.rowMain}>
                <a href={hrefOf("otherpay", x.id)}>
                  {x.id}: {say(`type.${x.type}`)}</a>
                <span className={v.muted}>{o.payee(x.payee)}</span>
                <a className={v.itemLink}
                  href={itemHref("other-payment", x.id)}>
                  {say("page.item")}</a>
                <span className={v.muted}>
                  {waitingSeat(x) === null ? "" : say("list.waits",
                    { who: say(`seat.${waitingSeat(x) ?? "hr"}`) })}
                  {mine.has(x.id) ? ` ${say("list.you")}` : ""}</span>
              </span>
              <span className={v.rowSide}>
                <Amt n={x.amount} />
                <Status state={stateOf(x)} say={say} />
                <NotPayroll say={say} />
              </span>
            </li>))}
          </ul>
        </Card>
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
