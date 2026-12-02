import { useState } from "react";
import type { Edit } from "../demo/data/shifts-types";
import { itemHref } from "../item/href";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { personFor } from "../demo/time-off";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { useShiftsAct } from "./act";
import { autoPlanFor, buildView, cellFor, type ShiftsView } from "./model";
import { doer, editOps, Ids, rosterAudit, shiftWord } from "./ops";
import { PlacementNotes } from "./Suggestions";
import s from "./shifts.module.css";
import { Card } from "../ui/kit";

/** A cell's editor: pick a shift, see what it does, then put it. */
export function EditCell(p: { id: string; date: string; branchId: string;
  monday: string; onClose: () => void }) {
  const { t } = useLocale();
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
    <Card pad="none" container><div className={s.panel} role="group"
      aria-label={t("swShifts.rtChangeAria")}>
      <div className={s.form}>
        <label className={s.field}>
          <span>{person.name}, {d.shifts.lib.dayWord(p.date)}</span>
          <select value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="off">{t("swShifts.rtOff")}</option>
            {d.shifts.shifts.map((x) => (
              <option key={x.id} value={x.id}>{x.label}, {d.shifts.lib
                .hours(x, cell.ramadan, p.date)}</option>
            ))}
          </select>
        </label>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={same} onClick={save}>{t("swShifts.rtPut")}
        </button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={p.onClose}>{t("swShifts.rtCancel")}</button>
      </div>
      {pl !== null && <PlacementNotes d={d} pl={pl} who={person.name} />}
    </div></Card>
  );
}

/** Auto-schedule: fills the gaps from patterns, availability, leave. */
export function AutoPanel(p: { v: ShiftsView; branchId: string;
  monday: string; onClose: () => void }) {
  const { t } = useLocale();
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
    <Card pad="none" container>
      <div className={s.panel} aria-label={t("swShifts.rtAutoAria")}>
      <h2 className={s.h2}>{t("swShifts.rtAutoHead")}</h2>
      <p className={s.muted}>{t("swShifts.rtAutoHelp")}</p>
      {plan.steps.length === 0 ? <p>{t("swShifts.rtNoGap")}</p> : (
        <ul className={s.list}>
          {plan.steps.map((x) => (
            <li key={x.gap.id} className={s.item}>
              <a className={s.link} href={itemHref("shift-gap", x.gap.id)}>
                {d.shifts.lib.gapWords(x.gap)}</a>
              <span>{t("swShifts.rtTakes", { name: name(x.pick.employeeId),
                shift: shiftWord(d, x.pick.shiftId), mode: x.pick.mode ===
                  "loan" ? t("swShifts.rtLoan") : t("swShifts.rtSame") })}
              </span>
            </li>
          ))}
        </ul>
      )}
      {plan.unfilled.length > 0 && (
        <p className={s.muted}>{t(plan.unfilled.length > 3
          ? "swShifts.rtUnfilledMore" : "swShifts.rtUnfilled", {
            n: plan.unfilled.length, days: plan.unfilled.slice(0, 3)
              .map((g) => d.shifts.lib.dayWord(g.date)).join(", ") })}</p>
      )}
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={plan.steps.length === 0} onClick={accept}>{t(
            "swShifts.rtPutAll")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={p.onClose}>{t("swShifts.rtDiscard")}</button>
        <span className={s.muted}>{t("swShifts.rtExtraAdds")} <Money
          value={plan.cost} size="sm" /></span>
      </div>
    </div></Card>
  );
}
