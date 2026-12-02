import { ExplainLink } from "../components/explain";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { meOf } from "../payrun/flow/view";
import b from "../ui/button.module.css";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { Avatar, Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { CAPS, FIXED, SEATS, explainSeat, matrixFor, seatWhyNot,
  type Cap, type SeatsDraft } from "./seats";
import { useInsights } from "./useInsights";
import type { WordKey } from "./words";
import s from "./insights.module.css";
import x from "./seats.module.css";
import l from "../ledger/ledger.module.css";

const ROLES = ["gm", "hr", "manager", "it", "employee"] as const;
const isSeat = (r: string): r is (typeof SEATS)[number] =>
  r === "hr" || r === "manager";

/** `#/insights/access`: who may open what. The General manager edits;
 * everyone else reads. Each seat explains itself. */
export function AccessPage() {
  const { say, lang, today, who } = useInsights();
  const { data: d, state, dispatch } = useDemo();
  const toast = useToast();
  const me = meOf(d, state);
  const editor = state.role === "gm" && !state.readOnly;
  const word = (k: string): string => say(k as WordKey);
  const send = (e: SeatsDraft, done: string): void => {
    const why = seatWhyNot(state, e);
    if (why !== null) { toast.show(word(`se.err.${why}`)); return; }
    dispatch({ type: "insights-seats", event: { ...e, by: me, on: today } });
    toast.show(done);
  };
  const toggle = (seat: "hr" | "manager", cap: Cap, allowed: boolean)
    : void => {
    const v = { cap: word(`se.cap.${cap}`).toLowerCase(),
      seat: word(`se.role.${seat}`) };
    send({ kind: "set", seat, cap, allowed },
      say(allowed ? "se.ev.allow" : "se.ev.deny", v));
  };
  const detail = (e: (typeof state.insSeats)[number]): string => {
    const v = { seat: word(`se.role.${e.seat}`),
      cap: e.kind === "set" ? word(`se.cap.${e.cap}`).toLowerCase() : "" };
    return say(e.kind === "reset" ? "se.ev.reset"
      : e.allowed ? "se.ev.allow" : "se.ev.deny", v);
  };
  return (
    <div className={l["page"]}>
      <PageHead title={say("se.title")} lede={say("se.lede")} />
      <p className={l["note"]}>{say("se.say")}</p>
      {!editor && <p className={l["note"]}>{say("se.readOnly")}</p>}
      <Card as="section" ariaLabel={say("se.matrix.h")}>
        <SectionHeader level={2} title={say("se.matrix.h")} />
        <div className={x["wrap"]} role="region" tabIndex={0}
          aria-label={say("se.matrix.h")}>
          <table className={l["table"]}>
            <thead><tr>
              <th scope="col">{say("se.col.seat")}</th>
              {CAPS.map((c) => (
                <th key={c} scope="col" className={x["center"]}>
                  {word(`se.cap.${c}`)}</th>))}
              <th scope="col">{say("se.col.why")}</th>
            </tr></thead>
            <tbody>{ROLES.map((r) => {
              const m = matrixFor(r, state.insSeats);
              const seat = word(`se.role.${r}`);
              const fixed = FIXED[r];
              return (
                <tr key={r}>
                  <th scope="row">
                    <span className={x["seatName"]}>{seat}</span>
                    {fixed !== undefined && (
                      <span className={x["fixed"]}>{say(fixed)}</span>)}
                  </th>
                  {CAPS.map((c) => {
                    const ok = isSeat(r) && editor &&
                      seatWhyNot(state, { kind: "set", seat: r, cap: c,
                        allowed: !m[c] }) === null;
                    return (
                      <td key={c} className={x["center"]}>
                        <label className={x["box"]}>
                          <input type="checkbox" checked={m[c]}
                            disabled={!ok}
                            aria-label={say("se.cell", { seat,
                              cap: word(`se.cap.${c}`) })}
                            onChange={() => {
                              if (isSeat(r)) toggle(r, c, !m[c]);
                            }} />
                        </label>
                      </td>);
                  })}
                  <td>
                    <span className={x["tools"]}>
                      <ExplainLink explanation={explainSeat(r,
                        state.insSeats, lang)}>
                        {say("se.why.btn")}</ExplainLink>
                      {isSeat(r) && (
                        <button type="button"
                          className={`${b.btn} ${b.quiet}`}
                          disabled={!editor || seatWhyNot(state,
                            { kind: "reset", seat: r }) !== null}
                          onClick={() => send({ kind: "reset", seat: r },
                            say("se.reset.done", { seat }))}>
                          {say("se.reset", { seat })}</button>)}
                    </span>
                  </td>
                </tr>);
            })}</tbody>
          </table>
        </div>
        <p className={l["note"]}>{say("se.depNote")}</p>
        <p className={l["note"]}>{say("se.roNote")}</p>
      </Card>
      <Card as="section" informational ariaLabel={say("se.log.h")}>
        <SectionHeader level={2} title={say("se.log.h")} />
        {state.insSeats.length === 0 ? (
          <Empty compact art="calendar" title={say("se.log.none")} />) : (
          <div className={x["wrap"]} role="region" tabIndex={0}
            aria-label={say("se.log.h")}>
            <table className={l["table"]}>
              <thead><tr>
                {(["when", "by", "what"] as const).map((k) => (
                  <th key={k} scope="col">{say(`se.log.${k}`)}</th>))}
              </tr></thead>
              <tbody>{[...state.insSeats].reverse().map((e) => (
                <tr key={e.seq}><td>{formatDate(e.on, lang)}</td>
                  <td><span className={s["person"]}>
                    <Avatar id={e.by} name={who(e.by)} size={24} />
                    {who(e.by)}</span></td><td>{detail(e)}</td></tr>))}
              </tbody>
            </table>
          </div>)}
      </Card>
      <PageFoot />
    </div>
  );
}
