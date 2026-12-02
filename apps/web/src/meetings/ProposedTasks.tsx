import { useState } from "react";
import { nextTaskId } from "../demo/tasks-state";
import { TASKS_HREF } from "../tasks/model";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { isIsoDay, type Meeting, type ProposedTask } from "./model";
import s from "./page.module.css";
import type { Page } from "./usePage";

interface RowProps { o: Page; m: Meeting; t: ProposedTask; edit: boolean }

function Row({ o, m, t, edit }: RowProps) {
  const { say } = o;
  const toast = useToast();
  const [title, setTitle] = useState(t.title);
  const [owner, setOwner] = useState(t.ownerId ?? "");
  const [due, setDue] = useState(t.due ?? "");
  const open = edit && t.state === "proposed";
  const dirty = title !== t.title || owner !== (t.ownerId ?? "") ||
    due !== (t.due ?? "");
  const ready = t.ownerId !== null && t.due !== null;
  const why = dirty ? say("ptask.why.save") : !ready
    ? say("ptask.why.set") : "";
  const base = { id: m.id, task: t.id, by: o.me };
  const save = (): void => {
    o.act({ type: "meeting-task-edit", ...base, title,
      ownerId: owner === "" ? null : owner,
      due: isIsoDay(due) ? due : null });
    toast.show(say("ptask.toast.saved"));
  };
  const accept = (): void => {
    if (t.ownerId === null || t.due === null) return;
    const taskId = nextTaskId(o.state);
    o.act({ type: "meeting-task-accept", ...base, taskId });
    o.dispatch({ type: "task-assign", draft: { title: t.title,
      assigneeId: t.ownerId, assignerId: o.me, dueDate: t.due,
      linkedTo: { type: "meeting", id: m.id }, createdBy: o.me,
      createdOn: o.today, note: say("ptask.note", { id: m.id,
        title: m.title }) } });
    toast.show(say("ptask.toast.accepted", { name: o.name(t.ownerId) }));
  };
  const back = (): void => {
    o.act({ type: "meeting-task-undo", ...base });
    if (t.taskId !== null) {
      o.dispatch({ type: "task-unassign", id: t.taskId });
    }
    toast.show(say("ptask.toast.undone"));
  };
  return (
    <Card as="li" variant="flat" pad="md" container>
      <div className={s.grid3}>
        <label className={s.field}>{say("ptask.name")}
          <input value={title} maxLength={120} disabled={!open}
            onChange={(e) => setTitle(e.target.value)} /></label>
        <label className={s.field}>{say("ptask.owner")}
          <select value={owner} disabled={!open}
            onChange={(e) => setOwner(e.target.value)}>
            <option value="">{say("ptask.unset")}</option>
            {[m.organiserId, ...m.invitees.map((i) => i.personId)]
              .map((id) => <option key={id} value={id}>{o.name(id)}
              </option>)}
          </select></label>
        <label className={s.field}>{say("ptask.due")}
          <input type="date" value={due} disabled={!open}
            onChange={(e) => setDue(e.target.value)} /></label>
      </div>
      <p className={s.muted}>{say("ptask.rule", { rule: t.rule })}</p>
      {t.state !== "proposed" && (
        <div>
          <StatusChip tone={t.state === "accepted" ? "positive"
            : "neutral"}>{say(`ptask.state.${t.state}`)}</StatusChip>
        </div>)}
      <div className={s.actions}>
        {open && <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={!dirty || title.trim().length < 3}
          onClick={save}>{say("ptask.save")}</button>}
        {open && <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={why !== ""} onClick={accept}>
          {say("ptask.accept")}</button>}
        {open && <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => {
            o.act({ type: "meeting-task-skip", ...base });
            toast.show(say("ptask.toast.skipped"));
          }}>{say("ptask.skip")}</button>}
        {edit && t.state !== "proposed" && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={back}>{say("ptask.undo")}</button>)}
        {t.state === "accepted" && (
          <a href={TASKS_HREF}>{say("ptask.open")}</a>)}
      </div>
      {open && why !== "" && <p className={s.muted}>{why}</p>}
    </Card>
  );
}

/** The tasks the assistant proposed: nothing is a task until accepted. */
export function ProposedTasks(p: { o: Page; m: Meeting; edit: boolean }) {
  const tasks = p.m.minutes?.tasks ?? [];
  const { say } = p.o;
  return (
    <Card as="section" variant="flat" pad="md" container
      labelledBy="mt-ptasks">
      <SectionHeader level={3} id="mt-ptasks" title={say("ptask.title")} />
      <div className={s.body}>
        <p className={s.muted}>{say("ptask.lede")}</p>
        {tasks.length === 0 ? <p className={s.muted}>{say("ptask.none")}</p>
          : (
            <ul className={s.cards}>
              {tasks.map((t) => (
                <Row key={`${t.id}-${t.title}-${t.ownerId ?? ""}-${t.due ??
                  ""}-${t.state}`} o={p.o} m={p.m} t={t} edit={p.edit} />))}
            </ul>)}
      </div>
    </Card>
  );
}
