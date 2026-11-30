import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { ScheduleOneOne } from "../../meetings/ScheduleOneOne";
import b from "../../ui/button.module.css";
import { mayAct } from "./access";
import { checkClash } from "./clash";
import { briefFor, heldList, managerOf, mayBrief, privateNotes, sharedView }
  from "./oneone";
import { addDaysIso, clashRulesOf, type Ctx } from "./source";
import { Empty } from "../../ui/templates";
import { Basis, ClashNotes, NotAvailable, Page, Pill, useAct, useOps }
  from "./ui";
import s from "./ops.module.css";

/**
 * `#/intel/one-on-one` and `#/intel/one-on-one/<person>`. The person's
 * own page shows only the shared agenda, the date and the agreed
 * actions. The brief and the private notes open only for the line
 * manager (oneone.ts cuts them before anything is drawn).
 */
export function OneOnOnePage(p: { id?: string }) {
  const c = useOps();
  if (p.id !== undefined && p.id !== c.viewer.me) {
    return mayBrief(c, p.id) ? <Brief id={p.id} /> : <NotAvailable />;
  }
  const reports = c.staff.filter((x) => managerOf(c, x.id) === c.viewer.me);
  const mine = managerOf(c, c.viewer.me);
  const office = c.viewer.role === "hr" || c.viewer.role === "gm";
  return (
    <Page id="intel-oo" title="1-on-1"
      state={{ word: reports.length > 0
        ? `${String(reports.length)} in your team`
        : mine !== null ? "With your manager" : "Nothing to prepare" }}
      lede="Prepare for a one-to-one from the records already in the app, and
        keep one agenda both of you can see.">
      {reports.length > 0 && (
        <section className={s.section} aria-labelledby="oo-team">
          <h2 className={s.h2} id="oo-team">Your team</h2>
          <ul className={s.list}>
            {reports.map((r) => {
              const v = sharedView(c, c.viewer.me, r.id);
              return (
                <li key={r.id} className={s.card}>
                  <div className={s.cardHead}>
                    <h3 className={s.cardTitle}>{r.name.en}</h3>
                    <span className={s.meta}>{v.date === null
                      ? "Date to be set" : `Next: ${v.date}${v.time === null
                        ? "" : ` at ${v.time}`}`}</span>
                  </div>
                  <a className={`${b.btn} ${b.secondary}`}
                    href={hrefOf("intel", "one-on-one", r.id)}>
                    Prepare the brief</a>
                  <ScheduleOneOne personId={r.id} />
                </li>);
            })}
          </ul>
        </section>)}
      {mine !== null && <Mine managerId={mine} />}
      {office && <Held />}
      <Basis>Read from: goals and key results, tasks, leave, recognition
        notes and last meeting's open questions in this app. The brief and
        the manager's private notes are the manager's alone: the person
        sees the shared agenda, the date and the actions agreed. Nothing
        is read from Slack or Jira, and nothing is recorded.</Basis>
    </Page>
  );
}

function Held() {
  const c = useOps();
  const rows = heldList(c);
  return (
    <section className={s.section} aria-labelledby="oo-held">
      <h2 className={s.h2} id="oo-held">Meetings held</h2>
      <p className={s.muted}>HR sees that a meeting took place, never what
        was said.</p>
      <ul className={s.list}>
        {rows.map((m) => (
          <li key={m.id} className={s.cardHead}>
            <span>{c.name(m.managerId)} with {c.name(m.employeeId)}</span>
            <span className={s.meta}>{m.on}</span>
          </li>))}
        {rows.length === 0 && <li className={s.muted}>None yet.</li>}
      </ul>
    </section>
  );
}

function Mine(p: { managerId: string }) {
  const c = useOps();
  return (
    <section className={s.section} aria-labelledby="oo-mine">
      <h2 className={s.h2} id="oo-mine">With your manager</h2>
      <Shared c={c} managerId={p.managerId} employeeId={c.viewer.me} />

    </section>
  );
}

/** The shared half: date, agenda (anyone adds), agreed actions. */
function Shared(p: { c: Ctx; managerId: string; employeeId: string }) {
  const act = useAct();
  const [text, setText] = useState("");
  const v = sharedView(p.c, p.managerId, p.employeeId);
  const can = mayAct(p.c.viewer);
  const add = (): void => {
    act.log({ kind: "oo-agenda", meetingId: v.id, text: text.trim() },
      "Added to the agenda.");
    setText("");
  };
  return (
    <div className={s.section}>
      {v.date === null ? <Empty compact title="No date set" /> : (
        <p>{`Next one-to-one: ${v.date}` +
          `${v.time === null ? "" : ` at ${v.time}`}, ${p.c.name(
            p.managerId)} and ${p.c.name(p.employeeId)}.`}</p>)}
      <h3 className={s.groupTitle}>Agenda (shared)</h3>
      <ul className={s.list} aria-label="Shared agenda">
        {v.carried.map((q) => (
          <li key={q}>{q} <Pill>Open from last time</Pill></li>))}
        {v.agenda.map((a) => (
          <li key={a.seq}>{a.text}{" "}
            <span className={s.meta}>added by {p.c.name(a.by)}</span></li>))}
        {v.carried.length + v.agenda.length === 0 && (
          <li className={s.muted}>Nothing on the agenda yet.</li>)}
      </ul>
      {can && (
        <div className={s.row}>
          <label className={s.field}><span>Add a topic to the agenda</span>
            <input className={s.input} value={text}
              onChange={(e) => setText(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={text.trim() === ""} onClick={add}>Add topic</button>
        </div>)}
      <h3 className={s.groupTitle}>Actions agreed</h3>
      <ul className={s.list} aria-label="Actions agreed">
        {v.actions.map((a) => (
          <li key={a.seq}>{a.text}{" "}
            <span className={s.meta}>{`${p.c.name(a.ownerId)}, due ` +
              `${a.due}${a.done ? ", done" : ""}`}</span></li>))}
        {v.actions.length === 0 && <li className={s.muted}>None yet.</li>}
      </ul>
    </div>
  );
}

function Brief(p: { id: string }) {
  const c = useOps();
  const act = useAct();
  const brief = briefFor(c, p.id);
  const me = c.viewer.me;
  const v = sharedView(c, me, p.id);
  const notes = privateNotes(c, me, p.id);
  const [date, setDate] = useState(v.date ?? "");
  const [time, setTime] = useState(v.time ?? "10:00");
  const [note, setNote] = useState("");
  const [todo, setTodo] = useState("");
  const [owner, setOwner] = useState(p.id);
  const [due, setDue] = useState(addDaysIso(c.asOf, 7));
  if (brief === null) return <NotAvailable />;
  const warn = date === "" ? [] : checkClash({ date, start: time,
    end: time === "" ? undefined : addMinutes(time, 30), kind: "meeting",
    who: [me, p.id] }, clashRulesOf(c));
  return (
    <Page id="intel-brief" title={`1-on-1 with ${c.name(p.id)}`}
      lede="Your private brief from the app's own records. The person sees
        the date, the shared agenda and the actions you agree: nothing else
        on this page."
      back={{ label: "1-on-1", href: hrefOf("intel", "one-on-one") }}>
      <section className={s.section} aria-labelledby="br-when">
        <h2 className={s.h2} id="br-when">Date</h2>
        <div className={s.row}>
          <label className={s.field}><span>Date</span>
            <input type="date" className={s.input} value={date}
              onChange={(e) => setDate(e.target.value)} /></label>
          <label className={s.field}><span>Time</span>
            <input type="time" className={s.input} value={time}
              onChange={(e) => setTime(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={date === ""} onClick={() => act.log({ kind: "oo-plan",
              meetingId: v.id, managerId: me, employeeId: p.id, date,
              time }, "Date saved. The person can see it.")}>Save date
          </button>
        </div>
        <ClashNotes warnings={warn} name={c.name} />
      </section>
      <section className={s.section} aria-labelledby="br-brief">
        <h2 className={s.h2} id="br-brief">Brief (private to you)</h2>
        <ul className={s.list}>
          <li className={s.card}><h3 className={s.groupTitle}>Goals and
            key results</h3>
          <ul>{brief.goals.map((g) => (
            <li key={g.title}>{g.title}: {g.progressText}, {g.status}</li>))}
          {brief.krs.map((k) => (
            <li key={k.title}>{k.title}: {k.status}, last check-in
              {` ${String(k.daysSince)} days ago`}</li>))}
          {brief.goals.length + brief.krs.length === 0 && (
            <li className={s.muted}>No goals set.</li>)}</ul></li>
          <li className={s.card}><h3 className={s.groupTitle}>Tasks</h3>
            <p className={s.meta}>{String(brief.tasks.open)} open.</p>
            <ul>{brief.tasks.overdue.map((t) => (
              <li key={t.title}>Slipped: {t.title}, was due {t.due}</li>))}
            {brief.tasks.soon.map((t) => (
              <li key={t.title}>Due soon: {t.title}, {t.due}</li>))}</ul>
          </li>
          <li className={s.card}><h3 className={s.groupTitle}>Leave and
            requests</h3>
          <p className={s.meta}>{brief.leave.availableDays === null
            ? "No leave balance on file." : `${String(
              brief.leave.availableDays)} days of annual leave available.`}
          {brief.leave.nextBooked === null ? " No leave booked ahead."
            : ` Next booked leave from ${brief.leave.nextBooked}.`}
          {brief.leave.waiting > 0 ? ` ${String(brief.leave.waiting)} ` +
            "leave request(s) waiting for an answer." : ""}</p></li>
          <li className={s.card}><h3 className={s.groupTitle}>Recognition
            notes</h3>
          <ul>{brief.recognition.map((r) => (
            <li key={r.text}>{r.text} <span className={s.meta}>{r.from},
              {` ${r.on}`}</span></li>))}
          {brief.recognition.length === 0 && (
            <li className={s.muted}>None recorded.</li>)}</ul></li>
          <li className={s.card}><h3 className={s.groupTitle}>From the last
            meeting</h3>
          {brief.lastMeeting === null ? <p className={s.muted}>No earlier
            meeting recorded.</p> : (
            <>
              <p className={s.meta}>Held {brief.lastMeeting.on}.</p>
              <ul>{brief.lastMeeting.open.map((q) => (
                <li key={q}>Still open: {q}</li>))}</ul>
            </>)}</li>
        </ul>
        <Basis>Read from: {brief.basis.join(", ")}.</Basis>
      </section>
      <section className={s.section} aria-labelledby="br-notes">
        <h2 className={s.h2} id="br-notes">Your private notes</h2>
        <p className={s.muted}>Only you can read these. They are not on the
          shared agenda, not in an export and not in the audit trail.</p>
        <ul className={s.list} aria-label="Private notes">
          {notes.map((n) => <li key={`${String(n.seq)}${n.text}`}
            className={s.card}>{n.text}</li>)}
          {notes.length === 0 && <li className={s.muted}>None yet.</li>}
        </ul>
        <div className={s.form}>
          <label className={s.field}><span>Add a private note</span>
            <textarea className={`${s.input} ${s.area}`} value={note}
              onChange={(e) => setNote(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={note.trim() === ""} onClick={() => {
              act.log({ kind: "oo-note", meetingId: v.id,
                text: note.trim() }, "Private note saved.");
              setNote("");
            }}>Save private note</button>
        </div>
      </section>
      <section className={s.section} aria-labelledby="br-shared">
        <h2 className={s.h2} id="br-shared">Shared with {c.name(p.id)}</h2>
        <Shared c={c} managerId={me} employeeId={p.id} />
        <div className={s.form}>
          <label className={s.field}><span>An action you agreed</span>
            <input className={s.input} value={todo}
              onChange={(e) => setTodo(e.target.value)} /></label>
          <div className={s.row}>
            <label className={s.field}><span>For</span>
              <select className={s.input} value={owner}
                onChange={(e) => setOwner(e.target.value)}>
                <option value={p.id}>{c.name(p.id)}</option>
                <option value={me}>Me</option></select></label>
            <label className={s.field}><span>Due</span>
              <input type="date" className={s.input} value={due}
                onChange={(e) => setDue(e.target.value)} /></label>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={todo.trim() === "" || due === ""}
              onClick={() => {
                act.book({ title: todo.trim(), assigneeId: owner,
                  dueDate: due, note: `Agreed in a one-to-one with ` +
                    `${c.name(p.id)}.` }, (taskId) => ({ kind: "oo-action",
                  meetingId: v.id, text: todo.trim(), ownerId: owner, due,
                  taskId }), "Action booked as a task.");
                setTodo("");
              }}>Book as a task</button>
          </div>
        </div>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => act.log({ kind: "oo-held", meetingId: v.id },
            "Marked as held. The next one starts a fresh agenda.")}>
          Mark this meeting as held</button>
      </section>
    </Page>
  );
}

function addMinutes(hm: string, n: number): string {
  const m = Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5)) + n;
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m %
    60).padStart(2, "0")}`;
}
