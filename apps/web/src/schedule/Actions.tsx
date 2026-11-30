import { useState } from "react";
import b from "../ui/button.module.css";
import type { Row } from "./derive";
import { mayManage } from "./rules";
import type { Sched } from "./useSched";
import s from "./schedule.module.css";

/**
 * A schedule's actions: Run now (demo), pause or resume, and delete (a
 * second press confirms, because a deleted schedule stays deleted). Shown
 * to the people who may manage it; everyone else sees nothing here.
 */
export function Actions(p: { row: Row; sched: Sched }) {
  const { row, sched } = p;
  const [sure, setSure] = useState(false);
  const { say, act, ctx, busy } = sched;
  if (!mayManage(ctx, row.s)) return null;
  const btn = `${b.btn} ${b.quiet}`;
  return (
    <span className={s.acts}>
      <button type="button" className={btn} disabled={busy !== null}
        onClick={() => void act.run(row.s)}>
        {busy === row.s.id ? say("act.running") : say("act.run")}</button>
      {row.status === "active" ? (
        <button type="button" className={btn}
          onClick={() => act.pause(row.s)}>{say("act.pause")}</button>
      ) : (
        <button type="button" className={btn}
          onClick={() => act.resume(row.s)}>{say("act.resume")}</button>
      )}
      {sure ? (
        <>
          <button type="button" className={btn}
            onClick={() => act.remove(row.s)}>{say("act.confirm")}</button>
          <button type="button" className={btn}
            onClick={() => setSure(false)}>{say("act.keep")}</button>
        </>
      ) : (
        <button type="button" className={btn}
          onClick={() => setSure(true)}>{say("act.delete")}</button>
      )}
    </span>
  );
}
