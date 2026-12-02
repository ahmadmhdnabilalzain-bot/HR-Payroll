import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { hoursOf, sheetKey } from "./calc";
import { PROJECTS } from "./seed";
import { entriesOf, mayLog, seesAll } from "./select";
import { isSigned } from "./state";
import { useWords } from "./parts";
import s from "./billing.module.css";

/** Quarter hours between 0.25 and 12, as whole minutes, or null. */
export function minutesOf(text: string): number | null {
  const h = Number(text);
  if (!Number.isFinite(h) || h < 0.25 || h > 12) return null;
  const m = Math.round(h * 60);
  return m % 15 === 0 ? m : null;
}

/** Log hours on a project: for oneself, or for anyone when the role
 * sees all projects. A signed-off month takes no more hours. */
export function LogForm(p: { defaultProject?: string }) {
  const { t, name, projectName } = useWords();
  const { data, state, dispatch } = useDemo();
  const me = personFor(data, state.role);
  const today = data.people.asOf;
  const active = PROJECTS.filter((x) => x.status === "active");
  // A person without the whole view logs on the projects they work on.
  const staffed = active.filter((x) => entriesOf(state).some((e) =>
    e.projectId === x.id && e.employeeId === me));
  const open = seesAll(state.role) || staffed.length === 0 ? active
    : staffed;
  const [project, setProject] = useState(p.defaultProject ??
    open[0]?.id ?? "");
  const [who, setWho] = useState(me);
  const [date, setDate] = useState(today);
  const [hrs, setHrs] = useState("1");
  const [billable, setBillable] = useState(true);
  const [said, setSaid] = useState("");
  if (!mayLog(state)) return null;
  const submit = (): void => {
    const minutes = minutesOf(hrs);
    if (minutes === null || date > today || date.length !== 10) {
      setSaid(t("billing.logBad"));
      return;
    }
    if (isSigned(state, sheetKey(who, date.slice(0, 7)))) {
      setSaid(t("billing.logLocked"));
      return;
    }
    dispatch({ type: "bill-log", entry: { employeeId: who,
      projectId: project, date, minutes, billable, loggedBy: me } });
    setSaid(t("billing.logSaved", { hours: hoursOf(minutes),
      name: name(who) }));
  };
  return (
    <Card as="section" labelledBy="bill-log" container
      className={s.block}>
      <SectionHeader level={2} id="bill-log" title={t("billing.logTitle")} />
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}>
        <label className={s.field}>{t("billing.logProject")}
          <select value={project} onChange={(e) =>
            setProject(e.target.value)}>
            {open.map((x) => (
              <option key={x.id} value={x.id}>{projectName(x)}</option>))}
          </select></label>
        {seesAll(state.role) && (
          <label className={s.field}>{t("billing.logPerson")}
            <select value={who} onChange={(e) => setWho(e.target.value)}>
              {data.people.people().map((x) => (
                <option key={x.id} value={x.id}>{name(x.id)}</option>))}
            </select></label>)}
        <label className={s.field}>{t("billing.logDate")}
          <input type="date" value={date} max={today}
            onChange={(e) => setDate(e.target.value)} /></label>
        <label className={s.field}>{t("billing.logHours")}
          <input type="number" inputMode="decimal" min="0.25" max="12"
            step="0.25" value={hrs}
            onChange={(e) => setHrs(e.target.value)} /></label>
        <label className={s.check}>
          <input type="checkbox" checked={billable}
            onChange={(e) => setBillable(e.target.checked)} />
          <span>{t("billing.logBillable")}</span></label>
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {t("billing.logSave")}</button>
        </div>
      </form>
      <p className={s.status} role="status">{said}</p>
    </Card>
  );
}
