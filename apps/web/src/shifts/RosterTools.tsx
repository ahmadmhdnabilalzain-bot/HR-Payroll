import { useState } from "react";
import type { Edit } from "../demo/data/shifts-types";
import { itemHref } from "../item/href";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { useShiftsAct } from "./act";
import { autoPlanFor, buildView, cellFor, type ShiftsView } from "./model";
import { doer, editOps, Ids, rosterAudit, shiftWord } from "./ops";
import { PlacementNotes } from "./Suggestions";
import s from "./shifts.module.css";

/** A cell's editor: pick a shift, see what it does, then put it. */
export function EditCell(p: { id: string; date: string; branchId: string;
  monday: string; onClose: () => void }) {
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const act = useShiftsAct();
  const cell = cellFor(v, p.id, p.date)!;
  const person = d.shifts.people.find((x) => x.id === p.id)!;
  const [pick, setPick] = useState<string>(cell.kind === "shift"
    ? cell.shiftId ?? "off" : "off");
  const edit: Edit = { shiftId: pick === "off" ? null : pick,
    branchId: p.branchId, asRole: cell.asRole, src: "edit" };
  const same = (cell.kind === "shift" ? cell.shiftId : null) ===
    edit.shiftId && cell.branchId === p.branchId;
  const pl = same ? null : d.shifts.lib.placement(v.ctx, p.id, p.date,
    edit);
  const save = (): void => {
    const ids = new Ids(state.shifts.nextN);
    const w = doer(d, state.role, personFor(d, state.role));
    act([...editOps(d, v, ids, w, p.id, p.date, edit), ids.op()],
      rosterAudit(d, "time.roster-edited", `{who} changed ${person.name} ` +
        `on ${d.shifts.lib.dayWord(p.date)} to ${shiftWord(d,
          edit.shiftId)}.`, p.branchId, p.monday),
      `${person.name}, ${d.shifts.lib.dayWord(p.date)}: ` +
      `${shiftWord(d, edit.shiftId)}.`);
    p.onClose();
  };
  return (
    <div className={s.panel} role="group" aria-label="Change this day">
      <div className={s.form}>
        <label className={s.field}>
          <span>{person.name}, {d.shifts.lib.dayWord(p.date)}</span>
          <select value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="off">Off</option>
            {d.shifts.shifts.map((x) => (
              <option key={x.id} value={x.id}>{x.label}, {d.shifts.lib
                .hours(x, cell.ramadan, p.date)}</option>
            ))}
          </select>
        </label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={same} onClick={save}>Put on the roster</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={p.onClose}>Cancel</button>
      </div>
      {pl !== null && <PlacementNotes d={d} pl={pl} who={person.name} />}
    </div>
  );
}

/** Auto-schedule: fills the gaps from patterns, availability, leave. */
export function AutoPanel(p: { v: ShiftsView; branchId: string;
  monday: string; onClose: () => void }) {
  const { data: d, state } = useDemo();
  const act = useShiftsAct();
  const plan = autoPlanFor(d, p.v, p.branchId);
  const name = (id: string): string => d.shifts.people.find((x) =>
    x.id === id)?.name ?? id;
  const accept = (): void => {
    const ids = new Ids(state.shifts.nextN);
    const w = doer(d, state.role, personFor(d, state.role));
    const ops = plan.steps.flatMap((x) => editOps(d, buildView(d,
      state.shifts), ids, w, x.pick.employeeId, x.gap.date, x.pick.edit));
    act([...ops, ids.op()], rosterAudit(d, "time.roster-auto",
      `{who} accepted the automatic schedule for ${d.shifts.branch(
        p.branchId).name}: ${String(plan.steps.length)} changes.`,
    p.branchId, p.monday), `${String(plan.steps.length)} changes put on ` +
      "the roster. Review them, then publish.");
    p.onClose();
  };
  return (
    <div className={s.panel} aria-label="Automatic schedule">
      <h2 className={s.h2}>Automatic schedule, for you to review</h2>
      <p className={s.muted}>It fills gaps from availability, leave and the
        rest and hours settings, and takes no overtime and no rest-day pay.
        Nothing changes until you put it on the roster, and nothing is
        published until you publish.</p>
      {plan.steps.length === 0 ? <p>No gap it can close without extra pay.
      </p> : (
        <ul className={s.list}>
          {plan.steps.map((x) => (
            <li key={x.gap.id} className={s.item}>
              <a className={s.link} href={itemHref("shift-gap", x.gap.id)}>
                {d.shifts.lib.gapWords(x.gap)}</a>
              <span>{name(x.pick.employeeId)} takes the {shiftWord(d,
                x.pick.shiftId)} shift ({x.pick.mode === "loan" ? "a loan"
                : "same branch"}).</span>
            </li>
          ))}
        </ul>
      )}
      {plan.unfilled.length > 0 && (
        <p className={s.muted}>It could not close {plan.unfilled.length}
          {" "}without extra pay or a new gap: {plan.unfilled.slice(0, 3)
            .map((g) => d.shifts.lib.dayWord(g.date)).join(", ")}
          {plan.unfilled.length > 3 ? " and more" : ""}. They stay in the
          list below with suggestions.</p>
      )}
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={plan.steps.length === 0} onClick={accept}>Put these on
          the roster</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={p.onClose}>Discard</button>
        <span className={s.muted}>Extra pay it adds: <Money
          value={plan.cost} size="sm" /></span>
      </div>
    </div>
  );
}
