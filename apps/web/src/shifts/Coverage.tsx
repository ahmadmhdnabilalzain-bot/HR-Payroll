import { useState } from "react";
import type { CoverCell, Gap, RoleKey } from "../demo/data/shifts-types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import { buildView, type Scope } from "./model";
import { Frame } from "./parts";
import type { Where } from "./route";
import s from "./shifts.module.css";
import { Card } from "../ui/kit";
import { SuggestList } from "./Suggestions";

const hourWord = (m: number): string =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:00`;

/** One role's hours down the side, the week's weekdays across. */
function RoleGrid(p: { role: RoleKey; branchId: string; week: string[];
  cells: CoverCell[] }) {
  const { t } = useLocale();
  const { data: d } = useDemo();
  const ruleIds = new Set(d.shifts.rules.filter((r) => r.branchId ===
    p.branchId && r.role === p.role).map((r) => r.id));
  const mine = p.cells.filter((c) => ruleIds.has(c.ruleId));
  const hours = [...new Set(mine.map((c) => c.at))].sort((a, z) => a - z);
  const days = p.week.filter((x) => d.shifts.lib.dow(x) < 5);
  const at = (date: string, h: number): CoverCell | undefined =>
    mine.find((c) => c.date === date && c.at === h);
  return (
    <div className={s.scroll} role="region" tabIndex={0}
      aria-label={t("swShifts.cvAria", {
        role: d.shifts.roleWord[p.role] })}>
      <table className={s.grid}>
        <caption className="visually-hidden">
          {t("swShifts.cvCaption", { role: d.shifts.roleWord[p.role] })}
        </caption>
        <thead><tr><th scope="col">{d.shifts.roleWord[p.role]}</th>
          {days.map((x) => <th key={x} scope="col">
            {d.shifts.lib.dayWord(x).slice(0, 7)}</th>)}</tr></thead>
        <tbody>
          {hours.map((h) => (
            <tr key={h}><th scope="row">{hourWord(h)}</th>
              {days.map((x) => {
                const c = at(x, h);
                if (c === undefined) return <td key={x} />;
                const word = c.status === "gap"
                  ? t("swShifts.cvShort", { n: String(c.min - c.have) })
                  : c.status === "over"
                    ? t("swShifts.cvOver", { n: String(c.have - c.max) })
                    : t("swShifts.cvOk");
                return (
                  <td key={x}><span className={s.cov}
                    data-state={c.status}>{t("swShifts.cvCell", {
                      have: c.have, min: c.min, word })}</span></td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GapRow(p: { g: Gap; mayAct: boolean; over: boolean }) {
  const { t } = useLocale();
  const { data: d } = useDemo();
  const [open, setOpen] = useState(false);
  return (
    <li className={s.item}>
      <div className={s.itemHead}>
        <a className={s.link} href={itemHref("shift-gap", p.g.id)}>
          {d.shifts.lib.gapWords(p.g, p.over)}</a>
        {!p.over && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? t("swShifts.cvHide") : t("swShifts.cvWho")}</button>
        )}
      </div>
      {open && <SuggestList gap={p.g} mayAct={p.mayAct} />}
    </li>
  );
}

export function Coverage(p: { where: Where; scope: Scope }) {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const { branchId, monday } = p.where;
  const week = d.shifts.lib.datesOf(monday, 1);
  const roles = [...new Set(d.shifts.rules.filter((r) => r.branchId ===
    branchId).map((r) => r.role))];
  const gaps = v.gaps.filter((g) => g.branchId === branchId);
  const overs = v.overs.filter((g) => g.branchId === branchId);
  const [all, setAll] = useState(false);
  const shownOver = all ? overs : overs.slice(0, 6);
  const may = p.scope.canPlan(branchId);
  return (
    <Frame where={p.where} scope={p.scope} title={t("swShifts.cvTitle")}
      lede={t("swShifts.cvLede")}>
      {roles.map((r) => <RoleGrid key={r} role={r} branchId={branchId}
        week={week} cells={v.grid} />)}
      <p className={s.muted}>{t("swShifts.cvLegend")}</p>
      <section className={s.section} aria-labelledby="gaps-h">
        <h2 className={s.h2} id="gaps-h">{t(
          "swShifts.cvGapsHead", { n: gaps.length })}</h2>
        {gaps.length === 0 ? (
          <p className={s.muted}>{t("swShifts.cvNoGaps")}</p>
        ) : (
          <Card pad="none" container><ul className={s.list}>{gaps.map((g) => (
            <GapRow key={g.id} g={g} mayAct={may} over={false} />))}</ul></Card>
        )}
      </section>
      <section className={s.section} aria-labelledby="over-h">
        <h2 className={s.h2} id="over-h">{t(
          "swShifts.cvOverHead", { n: overs.length })}</h2>
        {overs.length === 0 ? (
          <p className={s.muted}>{t("swShifts.cvNone")}</p>
        ) : (
          <>
            <Card pad="none" container>
              <ul className={s.list}>{shownOver.map((g) => (
              <GapRow key={g.id} g={g} mayAct={may} over />))}</ul></Card>
            {overs.length > 6 && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setAll(!all)}>{all
                  ? t("swShifts.cvFewer")
                  : t("swShifts.cvAll", { n: String(overs.length) })}
                </button>
            )}
          </>
        )}
      </section>
    </Frame>
  );
}
