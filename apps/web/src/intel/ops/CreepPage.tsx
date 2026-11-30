import { useState } from "react";
import b from "../../ui/button.module.css";
import { mayAct } from "./access";
import { creepRows, type Creep } from "./creep";
import { addDaysIso } from "./source";
import { Empty } from "../../ui/templates";
import { Basis, Page, Pill, Strip, useAct, useOps } from "./ui";
import s from "./ops.module.css";

/**
 * `#/intel/role-creep`: people whose recent work no longer matches
 * their role profile. A prompt to look, with the items it counted; it
 * never touches a grade. "Book a review" makes a task for the line
 * manager; "Decline" needs a reason, which stays in the page's own log.
 */
export function CreepPage() {
  const c = useOps();
  const rows = creepRows(c);
  const prompts = rows.filter((r) => r.prompt);
  const th = c.set.creep;
  return (
    <Page id="intel-creep" title="Role review prompts"
      state={prompts.length === 0 ? { word: "No prompts", tone: "success" }
        : { word: `${String(prompts.length)} to look at`,
          tone: "warning" }}
      lede="When the work a person was given no longer matches their role
        profile, here is a prompt to look at the role or the grade. It
        never changes either.">
      <Strip items={[["Prompts to look at", prompts.length],
        ["People checked", rows.length], ["Prompt at", `${String(
          th.minItems)} items, ${String(th.sharePct)}%`]]} />
      <ul className={s.list} aria-label="Role review prompts">
        {prompts.map((r) => <Row key={r.employeeId} r={r} />)}
        {prompts.length === 0 && (
          <li><Empty compact title="No one is above the threshold"
            why="Nobody has enough tasks outside their profile." /></li>)}
      </ul>
      {rows.length > prompts.length && (
        <section className={s.section} aria-labelledby="cr-all">
          <h2 className={s.h2} id="cr-all">Below the threshold</h2>
          <p className={s.muted}>Shown so the numbers can be checked. None of
            these is a prompt.</p>
          <ul className={s.list}>
            {rows.filter((r) => !r.prompt).map((r) => (
              <li key={r.employeeId} className={s.cardHead}>
                <span>{c.name(r.employeeId)}, {r.roleTitle}</span>
                <span className={s.meta}>{`${String(r.outside.length)} of ` +
                  `${String(r.items.length)} tasks outside the profile`}
                </span>
              </li>))}
          </ul>
        </section>)}
      <Basis>Read from: tasks given in the last 60 days and the next 30, and
        each person's role profile (responsibilities, purpose and KPIs).
        A task matches by shared words. Nothing is written to a grade, and
        the people checked are told nothing by this page.</Basis>
    </Page>
  );
}

function Row(p: { r: Creep }) {
  const c = useOps();
  const act = useAct();
  const r = p.r;
  const [reason, setReason] = useState("");
  const can = mayAct(c.viewer);
  const mgr = c.person(r.employeeId)?.approverId ?? c.viewer.me;
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{c.name(r.employeeId)}</h2>
        <Pill strong>{`${String(r.sharePct)}% outside the profile`}</Pill>
      </div>
      <p className={s.meta}>{r.roleTitle}. {r.gradeText}.</p>
      <p>{`${String(r.outside.length)} of ${String(r.items.length)} tasks ` +
        "do not match the profile:"}</p>
      <ul>
        {r.outside.map((i) => (
          <li key={i.id}>{i.title}, due {i.due}
            {i.higherRole === null ? "" : ` (looks like ${i.higherRole}` +
              " work)"}</li>))}
      </ul>
      <p className={s.basis}>{r.basis}</p>
      {r.state === "booked" && <p role="status">A review is booked.</p>}
      {r.state === "declined" && <p className={s.meta}>Declined: {r.reason}
      </p>}
      {r.state === "open" && can && (
        <div className={s.form}>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.book({ title: `Review the role of ` +
                `${c.name(r.employeeId)}`, assigneeId: mgr,
              dueDate: addDaysIso(c.asOf, 14), note: r.basis },
              (taskId) => ({ kind: "cr-book", employeeId: r.employeeId,
                taskId }), "Review booked as a task.")}>
              Book a review</button>
          </div>
          <label className={s.field}><span>Reason, if you decline</span>
            <input className={s.input} value={reason}
              onChange={(e) => setReason(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={reason.trim() === ""} onClick={() => act.log({
              kind: "cr-decline", employeeId: r.employeeId,
              reason: reason.trim() }, "Prompt declined.")}>Decline</button>
        </div>)}
    </li>
  );
}
