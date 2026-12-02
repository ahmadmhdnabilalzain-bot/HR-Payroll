import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { dayText } from "../people/words";
import b from "../ui/button.module.css";
import { Avatar, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import { Empty } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { maySign, stateOf, type CoRequest, type CoState } from "./state";
import { daysWord, useWords } from "./words";
import s from "./compoff.module.css";

/** The status word's tone: waiting attention, signed positive. */
const TONE: Record<CoState, KitTone> = { waiting: "attention",
  signed: "positive", declined: "critical", withdrawn: "neutral" };

/**
 * A list of comp-off requests, each with what the viewer may do: the
 * person withdraws their own while it waits; the one it is addressed to
 * (and HR and the General Manager) signs off or declines it and may
 * take that back. Nobody signs their own.
 */
export function RequestList(p: { items: readonly CoRequest[];
  showWho?: boolean }) {
  const say = useWords();
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const [why, setWhy] = useState<Record<string, string>>({});
  const [bad, setBad] = useState("");
  const nameOf = (id: string): string => data.people.person(id)?.name.en
    ?? id;
  const on = data.people.asOf;
  if (p.items.length === 0) return <Empty art="inbox"
    title={say("rq.none")} />;
  return (
    <ul className={s.list} aria-label={say("rq.title")}>
      {p.items.map((r) => {
        const st = stateOf(r);
        const may = maySign(state, r, me) && !state.readOnly;
        return (
          <li key={r.id} className={s.item}>
            {p.showWho === true && (
              <Avatar id={r.employeeId} name={nameOf(r.employeeId)}
                size={32} className={s.avatar} />)}
            <span className={s.grow}>
              <span className={s.who}>{r.id}</span>{" "}
              {p.showWho === true && <a href={hrefOf("compoff", "person",
                r.employeeId)}>{nameOf(r.employeeId)}</a>}{" "}
              {dayText(r.date, lang)}, {daysWord(say, r.halves)}
              <br />
              <span className={s.quiet}>{say("rq.by", {
                date: dayText(r.on, lang), name: nameOf(r.approverId) })}
              {" "}{r.reason}</span>
              {r.decision !== null && (
                <><br /><span className={s.quiet}>
                  {r.decision.verdict === "declined"
                    ? say("rq.declinedWhy", { name: nameOf(r.decision.by),
                      reason: r.decision.reason })
                    : say("rq.signedBy", { name: nameOf(r.decision.by),
                      date: dayText(r.decision.on, lang) })}</span></>)}
            </span>
            <StatusChip tone={TONE[st]}>{say(`rq.${st}`)}</StatusChip>
            <span className={s.actions}>
              {st === "waiting" && may && (<>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  aria-label={`${say("act.signOff")}: ${r.id}`}
                  onClick={() => {
                    dispatch({ type: "co-sign", id: r.id, by: me, on });
                    toast.show(say("toast.signed"));
                  }}>{say("act.signOff")}</button>
                <input aria-label={`${say("act.declineWhy")}: ${r.id}`}
                  placeholder={say("act.declineWhy")}
                  value={why[r.id] ?? ""} maxLength={200}
                  onChange={(e) => setWhy({ ...why,
                    [r.id]: e.target.value })} />
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  aria-label={`${say("act.decline")}: ${r.id}`}
                  onClick={() => {
                    const reason = why[r.id] ?? "";
                    if (reason.trim().length < 3) {
                      setBad(r.id);
                      return;
                    }
                    setBad("");
                    dispatch({ type: "co-decline", id: r.id, by: me, on,
                      reason });
                    toast.show(say("toast.declined"));
                  }}>{say("act.decline")}</button>
              </>)}
              {st === "waiting" && r.employeeId === me && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  aria-label={`${say("act.withdraw")}: ${r.id}`}
                  onClick={() => {
                    dispatch({ type: "co-withdraw", id: r.id, by: me,
                      on });
                    toast.show(say("toast.withdrawn"));
                  }}>{say("act.withdraw")}</button>)}
              {r.decision !== null && r.decision.by === me &&
                r.withdrawn === null && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  aria-label={`${say("act.undo")}: ${r.id}`}
                  onClick={() => {
                    dispatch({ type: "co-undo", id: r.id, by: me });
                    toast.show(say("toast.undone"));
                  }}>{say("act.undo")}</button>)}
            </span>
            {bad === r.id && <p role="alert" className={s.alert}>
              {say("form.short")}</p>}
          </li>);
      })}
    </ul>
  );
}
