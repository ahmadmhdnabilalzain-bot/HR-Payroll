import { useState } from "react";
import { addDays } from "./calc";
import { CLIENTS, PROJECTS as BILLING } from "../billing/seed";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { MAX_HOURS, standing, validDates, validHours } from "./state";
import { useP } from "./parts";
import type { Project } from "./types";
import s from "./projects.module.css";

/** Quiet "said" line under a form (a status the reader hears). */
const Said = (p: { text: string }) => (
  <p className={s.status} role="status">{p.text}</p>);

/** Make a project: a client or internal, an owner, dates, and the
 * billing project whose hours are the actual hours. */
export function NewProject() {
  const w = useP();
  const { say, data, dispatch, me } = w;
  const [name, setName] = useState("");
  const [client, setClient] = useState("");
  const [owner, setOwner] = useState(me);
  const [start, setStart] = useState(w.today);
  const [end, setEnd] = useState(addDays(w.today, 56));
  const [billing, setBilling] = useState("");
  const [said, setSaid] = useState("");
  const submit = (): void => {
    if (name.trim() === "" || !validDates(start, end)) {
      setSaid(say("p.bad"));
      return;
    }
    const nm = name.trim();
    dispatch({ type: "prj-create", project: { name: { en: nm, ar: nm },
      clientId: client === "" ? null : client, ownerId: owner,
      billingProjectId: billing === "" ? null : billing,
      status: "planning", start, end } as Omit<Project, "id"> });
    setSaid(say("p.said.made", { project: nm }));
    setName("");
  };
  return (
    <Card as="section" labelledBy="prj-new" pad="md" container>
      <SectionHeader level={2} id="prj-new" title={say("p.new")} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}>
        <label className={s.field}>{say("p.f.name")}
          <input value={name} maxLength={80}
            onChange={(e) => setName(e.target.value)} /></label>
        <label className={s.field}>{say("p.f.client")}
          <select value={client} onChange={(e) =>
            setClient(e.target.value)}>
            <option value="">{say("p.f.internal")}</option>
            {CLIENTS.map((c) => (
              <option key={c.id} value={c.id}>{c.name[w.lang]}</option>))}
          </select></label>
        <label className={s.field}>{say("p.f.owner")}
          <select value={owner} onChange={(e) => setOwner(e.target.value)}>
            {data.people.people().map((x) => (
              <option key={x.id} value={x.id}>{w.name(x.id)}</option>))}
          </select></label>
        <label className={s.field}>{say("p.f.start")}
          <input type="date" value={start}
            onChange={(e) => setStart(e.target.value)} /></label>
        <label className={s.field}>{say("p.f.end")}
          <input type="date" value={end}
            onChange={(e) => setEnd(e.target.value)} /></label>
        <label className={s.field}>{say("p.f.billing")}
          <select value={billing} onChange={(e) =>
            setBilling(e.target.value)}>
            <option value="">{say("p.f.noBilling")}</option>
            {BILLING.map((x) => (
              <option key={x.id} value={x.id}>{x.name[w.lang]}</option>))}
          </select></label>
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("p.f.make")}</button>
        </div>
      </form>
      <Said text={said} />
    </Card>
  );
}

/** Add a phase to a project (one name, shown in both languages). */
export function AddPhase(p: { project: Project }) {
  const { say, dispatch, lang } = useP();
  const [name, setName] = useState("");
  const [start, setStart] = useState(p.project.start);
  const [end, setEnd] = useState(p.project.end);
  const [said, setSaid] = useState("");
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      if (name.trim() === "" || !validDates(start, end)) {
        setSaid(say("p.bad"));
        return;
      }
      const nm = name.trim();
      dispatch({ type: "prj-phase", phase: { projectId: p.project.id,
        name: { en: nm, ar: nm }, start, end } });
      setSaid(say("p.said.phase", { phase: nm,
        project: p.project.name[lang] }));
      setName("");
    }}>
      <label className={s.field}>{say("p.f.phaseName")}
        <input value={name} maxLength={60}
          onChange={(e) => setName(e.target.value)} /></label>
      <label className={s.field}>{say("p.f.from")}
        <input type="date" value={start}
          onChange={(e) => setStart(e.target.value)} /></label>
      <label className={s.field}>{say("p.f.to")}
        <input type="date" value={end}
          onChange={(e) => setEnd(e.target.value)} /></label>
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          {say("p.f.phaseAdd")}</button>
      </div>
      <Said text={said} />
    </form>
  );
}

/** Put a person on a project for whole hours a week. */
export function AssignPerson(p: { project: Project }) {
  const w = useP();
  const { say, data, state, dispatch } = w;
  const [who, setWho] = useState(p.project.ownerId);
  const [hours, setHours] = useState("8");
  const [start, setStart] = useState(p.project.start);
  const [end, setEnd] = useState(p.project.end);
  const [said, setSaid] = useState("");
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      const h = Number(hours);
      if (!validHours(h) || !validDates(start, end)) {
        setSaid(say("p.bad"));
        return;
      }
      const clash = standing(state).some((x) => x.projectId ===
        p.project.id && x.personId === who && x.from <= end &&
        start <= x.to);
      if (clash) {
        setSaid(say("p.badAssign"));
        return;
      }
      dispatch({ type: "prj-assign", assignment: { projectId: p.project.id,
        personId: who, hoursPerWeek: h, from: start, to: end } });
      setSaid(say("p.said.assign", { name: w.name(who),
        project: w.projectName(p.project), h }));
    }}>
      <label className={s.field}>{say("p.f.person")}
        <select value={who} onChange={(e) => setWho(e.target.value)}>
          {data.people.people().map((x) => (
            <option key={x.id} value={x.id}>{w.name(x.id)}</option>))}
        </select></label>
      <label className={s.field}>{say("p.f.hours")}
        <input type="number" inputMode="numeric" min="1" max={MAX_HOURS}
          step="1" value={hours}
          onChange={(e) => setHours(e.target.value)} /></label>
      <label className={s.field}>{say("p.f.from")}
        <input type="date" value={start}
          onChange={(e) => setStart(e.target.value)} /></label>
      <label className={s.field}>{say("p.f.to")}
        <input type="date" value={end}
          onChange={(e) => setEnd(e.target.value)} /></label>
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          {say("p.f.assign")}</button>
      </div>
      <Said text={said} />
    </form>
  );
}

/** Give a task, linked to the project, through the shared task list. */
export function AddTask(p: { project: Project; people: readonly string[] }) {
  const w = useP();
  const { say, dispatch, me, today } = w;
  const [title, setTitle] = useState("");
  const [who, setWho] = useState(p.people[0] ?? p.project.ownerId);
  const [due, setDue] = useState(addDays(today, 14));
  const [said, setSaid] = useState("");
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      if (title.trim() === "" || !validDates(today, due)) {
        setSaid(say("p.bad"));
        return;
      }
      dispatch({ type: "task-assign", draft: { title: title.trim(),
        assigneeId: who, assignerId: me, dueDate: due,
        linkedTo: { type: "project", id: p.project.id }, createdBy: me,
        createdOn: today, note: "" } });
      setSaid(say("p.said.task", { name: w.name(who),
        title: title.trim() }));
      setTitle("");
    }}>
      <label className={s.field}>{say("p.f.taskTitle")}
        <input value={title} maxLength={100}
          onChange={(e) => setTitle(e.target.value)} /></label>
      <label className={s.field}>{say("p.f.taskWho")}
        <select value={who} onChange={(e) => setWho(e.target.value)}>
          {(p.people.length > 0 ? p.people : [p.project.ownerId])
            .map((id) => (
              <option key={id} value={id}>{w.name(id)}</option>))}
        </select></label>
      <label className={s.field}>{say("p.f.taskDue")}
        <input type="date" value={due} min={today}
          onChange={(e) => setDue(e.target.value)} /></label>
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          {say("p.f.taskAdd")}</button>
      </div>
      <Said text={said} />
    </form>
  );
}
