import { useState } from "react";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { minutesOf, whyNotSlot, type Meeting } from "./model";
import { Part, Pill } from "./pageParts";
import s from "./page.module.css";
import type { Page } from "./usePage";

/** An invited viewer answers: accept, decline, propose another time,
 * or take the reply back. */
export function ReplyPanel(p: { o: Page; m: Meeting }) {
  const { o, m } = p;
  const { say } = o;
  const toast = useToast();
  const mine = m.invitees.find((i) => i.personId === o.me);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(m.date);
  const [time, setTime] = useState(m.time);
  const [note, setNote] = useState("");
  if (mine === undefined || m.cancelled !== null) return null;
  const refusal = whyNotSlot(date, time, m.durationMin, o.today);
  const send = (reply: "accepted" | "declined" | "proposed"): void => {
    o.act({ type: "meeting-reply", id: m.id, personId: o.me, by: o.me, reply,
      proposal: reply === "proposed" ? { date, time } : null,
      note: reply === "accepted" ? "" : note, on: o.stamp() });
    toast.show(say(`reply.toast.${reply}`));
    setOpen(false);
  };
  return (
    <Part id="mt-reply" title={say("reply.title")}>
      <p className={s.muted}>{say("reply.now", { reply:
        say(`core.reply.${mine.reply}`) })} <Pill reply={mine.reply}
        say={say} /></p>
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => send("accepted")}>{say("reply.accept")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => send("declined")}>{say("reply.decline")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-expanded={open} onClick={() => setOpen(!open)}>
          {say("reply.propose")}</button>
        {mine.reply !== "pending" && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => {
              o.act({ type: "meeting-reply-undo", id: m.id,
                personId: o.me, by: o.me });
              toast.show(say("reply.toast.undone"));
            }}>{say("reply.undo")}</button>)}
      </div>
      {open && (
        <div className={s.form}>
          <div className={s.grid2}>
            <label className={s.field}>{say("reply.date")}
              <input type="date" value={date} min={o.today}
                onChange={(e) => setDate(e.target.value)} /></label>
            <label className={s.field}>{say("reply.time")}
              <input type="time" value={time}
                onChange={(e) => setTime(e.target.value)} /></label>
          </div>
          <label className={s.field}>{say("reply.note")}
            <input value={note} maxLength={300}
              onChange={(e) => setNote(e.target.value)} /></label>
          {refusal !== null && <p className={s.error} role="alert">
            {say(refusal === "date" ? "reply.badDate"
              : minutesOf(time) === null ? "reply.badTime"
                : "reply.badHours")}</p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={refusal !== null}
              onClick={() => send("proposed")}>{say("reply.send")}</button>
          </div>
        </div>)}
    </Part>
  );
}
