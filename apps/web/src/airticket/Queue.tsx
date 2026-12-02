import { fils } from "@payroll/engine";
import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { useToast } from "../ui/Toast";
import { Guide, PageHead } from "../ui/templates";
import { atClaimsVisible, atMayAct } from "./logic";
import { Guard, StateWord, useDay } from "./Parts";
import type { AtClaim } from "./state";
import { useW } from "./words";
import s from "./airticket.module.css";

/** The claim queue: sign off, decline, then book. */
export function Queue() {
  const w = useW();
  const day = useDay();
  const toast = useToast();
  const { data, state, dispatch } = useDemo();
  const [pick, setSeg] = useState<"mine" | "all" | null>(null);
  const all = atClaimsVisible(data, state);
  const mineRows = all.filter((c) => atMayAct(data, state, c));
  // Open on what waits for me; when nothing does, on every claim.
  const seg = pick ?? (mineRows.length > 0 ? "mine" : "all");
  const rows = seg === "all" ? all : mineRows;
  const by = personFor(data, state.role);
  const act = (type: "at-claim-sign" | "at-claim-book",
    c: AtClaim): void => {
    dispatch({ type, id: c.id, by, on: data.people.asOf,
      role: state.role });
    toast.show(w(type === "at-claim-book" ? "sBooked" : "signOff"));
  };
  const declineWith = (c: AtClaim, reason: string): void => {
    dispatch({ type: "at-claim-decline", id: c.id, by,
      on: data.people.asOf, role: state.role, reason });
    toast.show(w("sDeclined"));
  };
  return (
    <Guard title={w("queueTitle")}>
      <div className={s.frame}>
        <PageHead title={w("queueTitle")} lede={w("queueLede")} />
        <div className={s.tabs} role="group">
          {(["mine", "all"] as const).filter((k) => k === "all" ||
            seg === k || mineRows.length > 0).map((k) => (
            <button key={k} type="button" className={s.tab}
              aria-pressed={seg === k} onClick={() => setSeg(k)}>
              {w(k === "mine" ? "toAct" : "all")}</button>))}
        </div>
        {rows.length === 0 ? (
          <Guide title={w("nothingToDo")} why={w("nothingWhy")}
            steps={[w("nothingS1"), w("nothingS2"), w("nothingS3")]}
            way={{ label: w("nothingWay"), href: hrefOf("home") }} />)
          : <ul className={s.list}>{rows.map((c) => (
            <li key={c.id} className={s.row}>
              <span className={s.cell}>
                <a className={s.name}
                  href={hrefOf("airticket", "person", c.employeeId)}>
                  {data.people.person(c.employeeId)?.name.en}</a>
                <span className={s.muted}>{c.route}, {day(c.date)}</span>
                {c.requestId !== null && <span className={s.muted}>
                  {w("linkNote", { id: c.requestId })}</span>}
              </span>
              <Money value={fils(BigInt(c.amount))} size="sm" />
              <StateWord state={c.state} />
              {atMayAct(data, state, c) && (
                <span className={s.actions}>
                  {c.state === "ready-to-book"
                    ? <button type="button"
                      className={`${b.btn} ${b.primary}`}
                      onClick={() => act("at-claim-book", c)}>
                      {w("book")}</button>
                    : <button type="button"
                      className={`${b.btn} ${b.primary}`}
                      onClick={() => act("at-claim-sign", c)}>
                      {w("signOff")}</button>}
                  <DeclineControl label={w("decline")}
                    className={`${b.btn} ${b.secondary}`}
                    title={w("declineTitle")}
                    submitLabel={w("declineSubmit")}
                    onDecline={(reason) => declineWith(c, reason)} />
                </span>)}
            </li>))}</ul>}
      </div>
    </Guard>
  );
}
