import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import { Card, IconChip, SectionHeader } from "../ui/kit";
import { Banknote, Clock, Inbox, ListChecks } from "../ui/kit/icons";
import { useOptionalToast } from "../ui/Toast";
import { Empty } from "../ui/templates";
import b from "../ui/button.module.css";
import { Amt, Err, Page, Tabs } from "./Bits";
import { takingsExplain } from "./explain";
import type { Signoff } from "./model";
import { whySignoff } from "./plan";
import type { Pos } from "./usePos";
import { openShift, paidBy } from "./world";
import s from "./pos.module.css";

/** `#/pos`: today at the till, the shift, the queue, what waits. */
export function Overview(p: { pos: Pos }) {
  const { pos } = p;
  const { say, w } = pos;
  const toast = useOptionalToast();
  const sales = pos.todays();
  const cash = sales.reduce((n, x) => n + paidBy(x, "cash"), 0);
  const card = sales.reduce((n, x) => n + paidBy(x, "card"), 0);
  const sh = openShift(w);
  const queued = w.sales.filter((x) => x.sync === "queued").length;
  const waiting = w.signoffs.filter((x) => x.status === "waiting");
  return (
    <Page title={say("ov.title")}>
      <Tabs at="" say={say} office={pos.canPrice} />
      <p className={s.muted}>{say("ov.intro")}</p>
      <ul className={s.tiles}>
        <Card as="li" pad="md" container>
          <span className={s.tileHead}>
            <IconChip icon={Banknote} tone="accent" size={36} />
            <span>{say("ov.sales")}</span>
          </span>
          <span className={s.big}>
            <Explainable explanation={takingsExplain("today",
              pos.day(pos.today), cash, card, say)}>
              <Amt n={cash + card} /></Explainable></span>
          <span className={s.muted}>{say("ov.count",
            { n: sales.length })}</span>
        </Card>
        <Card as="li" pad="md" container>
          <span className={s.tileHead}>
            <IconChip icon={Clock} tone="accent" size={36} />
            <a href={hrefOf("pos", sh === undefined ? "till" : "shifts",
              ...(sh === undefined ? [] : [sh.id]))}>{say("ov.shift")}</a>
          </span>
          <span className={s.big}>{sh === undefined ? say("ov.noShift")
            : sh.number}</span>
          <span className={s.muted}>{sh === undefined ? say("ov.noShiftNote")
            : say("ov.shiftNote", { day: pos.day(sh.openedOn) })}</span>
        </Card>
        <Card as="li" pad="md" container>
          <span className={s.tileHead}>
            <IconChip icon={Inbox} tone="accent" size={36} />
            <a href={hrefOf("pos", "sales")}>{say("ov.queue")}</a>
          </span>
          <span className={s.big}>{pos.num(queued)}</span>
          <span className={s.muted}>{say(queued === 0 ? "ov.queueNone"
            : "q.waiting", { n: queued })}</span>
        </Card>
        <Card as="li" pad="md" container>
          <span className={s.tileHead}>
            <IconChip icon={ListChecks} tone="accent" size={36} />
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => {
                // With nothing waiting the list is empty and on screen:
                // say so, rather than scroll to it silently.
                if (waiting.length === 0) {
                  toast?.show(say("ov.signNone"));
                  return;
                }
                const h = document.getElementById("pos-signoffs");
                h?.scrollIntoView({ block: "start" });
                h?.focus();
              }}>{say("ov.signoffs")}</button>
          </span>
          <span className={s.big}>{pos.num(waiting.length)}</span>
          <span className={s.muted}>{say("ov.signoffsNote")}</span>
        </Card>
      </ul>
      <div id="pos-signoffs" tabIndex={-1} className={s.anchor}>
        <SectionHeader level={2} title={say("ov.signTitle")} />
      </div>
      {w.signoffs.length === 0 && (
        <Empty compact title={say("ov.signNone")} />)}
      <Card as="div" pad="none" container>
        <ul className={s.rows}>
          {[...w.signoffs].reverse().map((x) => (
            <SignRow key={x.id} pos={pos} x={x} />))}
        </ul>
      </Card>
      <Card as="div" pad="sm" variant="flat" informational>
        <p className={s.honest}>{say("ov.honest")}</p>
      </Card>
    </Page>
  );
}

function SignRow(p: { pos: Pos; x: Signoff }) {
  const { pos, x } = p;
  const { say, w } = pos;
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const ctx = { seat: pos.seat, log: pos.state.ledgerLog, host: pos.state };
  const why = x.status === "waiting" ? whySignoff(w, ctx, x.id, pos.me)
    : "not-waiting";
  const decide = (verdict: "sign-off" | "decline"): void => {
    if (verdict === "decline" && note.trim().length < 3) {
      setErr(say("why.need-reason"));
      return;
    }
    setErr("");
    pos.act({ type: "pos-signoff-decide", id: x.id, verdict, note,
      by: pos.me, on: pos.today });
  };
  return (
    <li className={s.row}>
      <div className={s.rowMain}>
        <strong>{say(x.kind === "line" ? "so.kindLine" : "so.kindSale",
          { pct: x.pct })}</strong>
        <span>{x.subject}</span>
        <span className={s.muted}>{say("so.by", { who: pos.who(
          x.requestedBy), day: pos.day(x.requestedOn) })}</span>
        {x.status !== "waiting" && <span className={s.muted}>
          {say(x.status === "signed" ? "so.signedBy" : "so.declinedBy",
            { who: pos.who(x.by), day: pos.day(x.on) })}
          {x.note !== "" ? `: ${x.note}` : ""}</span>}
      </div>
      {x.status === "waiting" && <div className={s.rowSide}>
        {why === null ? <>
          <label className={s.field}>{say("so.note")}
            <input value={note}
              onChange={(e) => setNote(e.target.value)} /></label>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => decide("sign-off")}>{say("so.sign")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => decide("decline")}>{say("so.decline")}</button>
          </div></> : <span className={s.muted}>
          {say(why === "own-signoff" ? "why.own-signoff"
            : "so.waitingFor")}</span>}
        <Err text={err} />
      </div>}
    </li>
  );
}
