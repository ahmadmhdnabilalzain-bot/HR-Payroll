import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { useShiftsAct } from "./act";
import { ChangeCard } from "./ChangeUi";
import { buildView, scopeOf } from "./model";
import { OpenCard, SwapCard } from "./OpenShifts";
import { doer, editOps, Ids, rosterAudit } from "./ops";
import s from "./shifts.module.css";
import { Card } from "../ui/kit";
import { SuggestList } from "./Suggestions";

/**
 * The fix, in place, on a Shifts item page: the suggestions for a gap,
 * the sign off for a claim or a swap, and for a check the one change it
 * points to. It uses the same cards as the Shifts pages.
 */
export function ShiftFix(p: { item: "shift-gap" | "shift-warning" |
  "shift-claim" | "shift-swap"; id: string }) {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const scope = scopeOf(d, state);
  const act = useShiftsAct();
  if (p.item === "shift-gap") {
    const g = [...v.gaps, ...v.overs].find((x) => x.id === p.id);
    if (g === undefined) return null;
    if (p.id.startsWith("over:")) return <p className={s.muted}>
      {t("swShifts.sfMoveGap")}</p>;
    return <SuggestList gap={g} mayAct={scope.canPlan(g.branchId)} />;
  }
  if (p.item === "shift-claim") {
    const o = v.opens.find((x) => x.id === p.id);
    return o === undefined ? null
      : <Card pad="none" container>
        <ul className={s.list}><OpenCard o={o} scope={scope} /></ul></Card>;
  }
  if (p.item === "shift-swap") {
    const ch = v.changes.find((x) => x.id === p.id);
    if (ch !== undefined) return <Card pad="none" container>
      <ul className={s.list}>
      <ChangeCard c={ch} scope={scope} /></ul></Card>;
    const w = v.swaps.find((x) => x.id === p.id);
    return w === undefined ? null
      : <Card pad="none" container>
        <ul className={s.list}><SwapCard w={w} scope={scope} /></ul></Card>;
  }
  const w = v.warnings.find((x) => x.id === p.id);
  if (w === undefined) return null;
  const person = d.shifts.people.find((x) => x.id === w.employeeId)!;
  const date = w.dates[0]!;
  const monday = d.shifts.lib.mondayOf(date);
  const mayAct = scope.canPlan(person.branchId);
  const off = (): void => {
    const ids = new Ids(state.shifts.nextN);
    act([...editOps(d, v, ids, doer(d, state.role, personFor(d, state.role)),
      person.id, date, { shiftId: null, src: "edit" }), ids.op()],
    rosterAudit(d, "time.roster-edited", `{who} took ${person.name} off ` +
      `${d.shifts.lib.dayWord(date)} after a roster check.`,
    person.branchId, monday), `${person.name} is off that day.`);
  };
  return (
    <div className={s.row}>
      {mayAct ? (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={off}>{t("swShifts.sfTake", { name: person.name,
          day: d.shifts.lib.dayWord(date) })}</button>
      ) : <p className={s.muted}>{t("swShifts.sfNoAccess")}</p>}
    </div>
  );
}
