import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
import { accessDoc } from "./doc";
import { IDEA, leaversOf, reviewTask, type Leaver } from "./model";

/**
 * `#/desk/access`: for each person who is leaving or has just left,
 * the company's own systems they must lose, and the equipment IT still
 * shows as held. A person marks a system closed once it is; one tap
 * books the access review for IT. It covers company systems only:
 * nothing here reads a personal account or a private message. No pay is
 * read.
 */
export function Access(p: { rest: string[] }) {
  const c = useDeskLite();
  const { state } = useDemo();
  const all = leaversOf(c, state);
  const [id] = p.rest;
  const shown = id === undefined ? all
    : all.filter((x) => x.employeeId === id);
  return (
    <Page id="access" title="Access review for leavers"
      lede="The company's own systems each leaver must lose, and the
        equipment still held, with a task for IT to close what is open."
      {...(id === undefined ? {} : { back: { label: "Access review",
        href: hrefOf("desk", "access") } })}
      actions={<DownloadDoc filename="access-review"
        doc={() => accessDoc(all, c.asOf)} />}>
      <Strip items={[["Leaving or recently left", all.length],
        ["Systems still open", all.reduce((n, x) => n + x.open, 0)],
        ["Past the last day with access open", all.filter((x) =>
          x.late).length]]} />
      {shown.length === 0 ? (
        <p className={s.muted}>No one is leaving or has left in the last
          90 days.</p>
      ) : (
        <ul className={s.list} aria-label="Leavers">
          {shown.map((x) => <Card key={x.employeeId} x={x} />)}
        </ul>)}
      <Basis>Read from: the leaving list, the staff list and IT's record
        of equipment. The list of systems is the company's own entry:
        company-owned systems only, no personal account and no private
        message is read. Marking a system closed records that a person
        did it; this page closes nothing itself.</Basis>
    </Page>
  );
}

function Card(p: { x: Leaver }) {
  const { x } = p;
  const c = useDeskLite();
  const act = useDo();
  const it = c.viewer.role === "it";
  const day = (iso: string): string => formatDate(iso, "en");
  const open = x.systems.filter((y) => y.state === "open");
  const task = reviewTask(x, c.asOf);
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{it ? x.name : (
          <a href={itemHref("desk", deskItemId("access", x.employeeId))}>
            {x.name}</a>)}</h2>
        <Pill strong={x.late}>{x.open === 0 ? "All closed" : x.late
          ? "Late: access still open" : "Access open"}</Pill>
      </div>
      <p className={s.meta}>{x.role}. {x.stage === "leaving"
        ? "Last working day" : "Left on"} {day(x.lastDay)}.</p>
      <ul className={s.choices} aria-label={`Systems for ${x.name}`}>
        {x.systems.map((y) => (
          <li key={y.system.id} className={s.check}>
            <span>{y.system.name}
              <span className={s.meta}> {y.system.owner}</span></span>
            {y.state === "closed" ? (
              <Pill strong>Closed {day(y.closedOn!)}</Pill>
            ) : (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => act.log({ idea: IDEA, kind: "access-close",
                  ref: x.employeeId, data: { system: y.system.id } },
                "Marked closed.")}>
                Mark {y.system.name} closed</button>)}
          </li>))}
      </ul>
      {x.equipment.length > 0 && (
        <p className={s.meta}>Equipment still held: {x.equipment.map((a) =>
          `${a.tag} ${a.model.name}`).join("; ")}.</p>)}
      {open.length > 0 && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.logMany(open.map((y) => ({ idea: IDEA,
              kind: "access-close", ref: x.employeeId,
              data: { system: y.system.id } })),
            `${String(open.length)} marked closed.`)}>
            Mark all {open.length} closed</button>
          {x.reviewTaskId === null && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act.book({ title: task.title,
                assigneeId: personFor(c.d, "it"), dueDate: task.dueDate,
                note: task.note }, { idea: IDEA, kind: "access-review",
                ref: x.employeeId }, "Review booked for IT.")}>
              Book the review for IT</button>)}
          {x.reviewTaskId !== null && <Pill>Review booked for IT</Pill>}
        </div>)}
    </li>
  );
}
