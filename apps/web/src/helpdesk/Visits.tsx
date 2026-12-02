import { useState } from "react";
import b from "../ui/button.module.css";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { deskHref, Empty, Field, Page, Tabs } from "./bits";
import type { Visit, VisitState } from "./model";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";
import { ticketOf } from "./world";
import s from "./helpdesk.module.css";

const STATES: readonly VisitState[] = ["requested", "booked", "done",
  "declined"];

function Row(p: { desk: Desk; v: Visit }) {
  const { desk, v } = p;
  const { say } = desk;
  const [booking, setBooking] = useState(false);
  const [who, setWho] = useState(v.assignee ?? "");
  const [err, setErr] = useState(false);
  const t = ticketOf(desk.w, v.ticketId);
  const set = (state: VisitState, assignee: string | null,
    reason?: string): void =>
    desk.act({ type: "hd-visit-set", id: v.id, state, assignee,
      by: desk.me, at: desk.now, ...(reason === undefined ? {}
        : { reason }) });
  const open = v.state === "requested" || v.state === "booked";
  const confirm = (): void => {
    if (who === "") { setErr(true); return; }
    set("booked", who);
    setBooking(false);
    setErr(false);
  };
  return (
    <li className={s.item}>
      <div className={s.itemMain}>
        <strong>{v.site}</strong>
        <span className={s.when}>{say("vis.window", { from:
          desk.day(v.from), to: desk.day(v.to) })}</span>
        <span>{say("vis.ticket")}:{" "}
          <a className={s.rowLink}
            href={deskHref("tickets", v.ticketId)}>
            {t?.ref ?? v.ticketId}</a></span>
        <span className={s.muted}>{v.assignee === null
          ? say("vis.nobody") : say("vis.assignee",
            { name: desk.who(v.assignee) })}</span>
        {v.note === "" ? null : <span className={s.muted}>{v.note}</span>}
        <DeclineReason reason={v.state === "declined"
          ? v.declineReason ?? null : null} />
        {booking ? <div className={s.actions}>
          <Field label={say("vis.who", { site: v.site })}>
            <select value={who} onChange={(e) => setWho(e.target.value)}>
              <option value="">{say("vis.choose")}</option>
              {desk.data.people.people().map((x) => <option key={x.id}
                value={x.id}>{x.name[desk.lang]}</option>)}
            </select></Field>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={confirm}>{say("vis.confirm")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => { setBooking(false); setErr(false); }}>
            {say("vis.cancel")}</button>
          {err ? <span className={s.error} role="alert">
            {say("vis.whoErr")}</span> : null}
        </div> : null}
      </div>
      <div className={s.actions}>
        <span className={s.pill}>
          {say(`vis.state.${v.state}` as WordKey)}</span>
        {desk.canWork && open && !booking ? <>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            aria-label={say("vis.bookFor", { site: v.site })}
            onClick={() => setBooking(true)}>{say("vis.book")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            aria-label={say("vis.doneFor", { site: v.site })}
            onClick={() => set("done", v.assignee)}>
            {say("vis.done")}</button>
          <DeclineControl label={say("vis.decline")}
            ariaLabel={say("vis.declineFor", { site: v.site })}
            title={say("vis.decline")} submitLabel={say("vis.decline")}
            className={`${b.btn} ${b.quiet}`}
            onDecline={(why) => set("declined", v.assignee, why)} />
        </> : null}
      </div>
    </li>
  );
}

/** Site visits asked for by customer tickets: book, done, decline. */
export function VisitList(p: { desk: Desk }) {
  const { desk } = p;
  const { say } = desk;
  const [f, setF] = useState<"" | VisitState>("");
  const mine = desk.w.visits.filter((v) => {
    const t = ticketOf(desk.w, v.ticketId);
    return t === undefined ? desk.access !== "it" : desk.sees(t);
  });
  const rows = mine.filter((v) => f === "" || v.state === f);
  const chips: ["" | VisitState, string][] = [["", say("vis.all")],
    ...STATES.map((x): ["" | VisitState, string] =>
      [x, say(`vis.state.${x}` as WordKey)])];
  return (
    <Page title={say("vis.title")}>
      <Tabs at="visits" />
      <p className={s.muted}>{say("vis.intro")}</p>
      <p className={s.honest}>{say("vis.records")}</p>
      {desk.canWork ? null : <p className={s.muted}>
        {say("vis.readOnly")}</p>}
      <ul className={s.chips} aria-label={say("vis.filter")}>
        {chips.map(([k, l]) => <li key={k}>
          <button type="button" aria-pressed={f === k}
            onClick={() => setF(k)}>{l}</button></li>)}
      </ul>
      {rows.length === 0
        ? <Empty text={say(desk.access === "it" ? "vis.itNone"
          : "vis.none")} />
        : <ul className={s.list}>
          {rows.map((v) => <Row key={v.id} desk={desk} v={v} />)}</ul>}
    </Page>
  );
}
