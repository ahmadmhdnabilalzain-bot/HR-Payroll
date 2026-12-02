import { useState } from "react";
import type { Fils } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { Banknote, CircleAlert, Clock, ShieldCheck } from "../ui/kit/icons";
import { shiftsHref } from "./route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { DownloadDoc } from "../ui/DownloadDoc";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { useShiftsAct } from "./act";
import { rosterDoc } from "./docs";
import { extraExplanation } from "./explain";
import {
  buildView,
  isPublished,
  type Scope,
} from "./model";
import { doer, Ids, publishOps, republishOps, rosterAudit } from "./ops";
import { CellFace, Frame, weekText } from "./parts";
import { AutoPanel, EditCell } from "./RosterTools";
import type { Where } from "./route";
import s from "./shifts.module.css";
import css from "./Roster.module.css";

/**
 * The branch roster for a week: people down the side, Monday to Sunday
 * across. A cell opens an editor that says what the change would do
 * before it is put on. The week's extra pay is shown, with how it was
 * worked out, before it is published. Publishing tells each person.
 */
export function Roster(p: { where: Where; scope: Scope }) {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const act = useShiftsAct();
  const { branchId, monday } = p.where;
  const week = d.shifts.lib.datesOf(monday, 1);
  const can = p.scope.canPlan(branchId);
  const [edit, setEdit] = useState<{ id: string; date: string } | null>(
    null);
  const [auto, setAuto] = useState(false);
  const here = d.shifts.people.filter((x) => x.branchId === branchId ||
    v.rows.find((r) => r.employeeId === x.id)!.cells.some((c) =>
      week.includes(c.date) && c.branchId === branchId &&
      c.kind === "shift"));
  const ids = new Set(here.map((x) => x.id));
  const published = isPublished(v, d, branchId, monday);
  const gaps = v.gaps.filter((g) => g.branchId === branchId &&
    week.includes(g.date));
  const overHours = v.overs.filter((g) => g.branchId === branchId &&
    week.includes(g.date)).reduce((n, g) => n + g.hours, 0);
  const warns = v.warnings.filter((w) => ids.has(w.employeeId) &&
    w.dates.some((x) => week.includes(x)));
  const pending = state.shifts.log.filter((c) => c.branchId === branchId &&
    c.afterPublish && !c.told && week.includes(c.date));
  const changed = new Set(state.shifts.log.filter((c) => c.afterPublish &&
    week.includes(c.date)).map((c) => `${c.employeeId}|${c.date}`));
  const extras = here.map((x) => ({ name: x.name, extra:
    d.shifts.lib.extraPay(x.id, v.rows.find((r) => r.employeeId === x.id)!
      .cells.filter((c) => week.includes(c.date))) }));
  const extraTotal = extras.reduce((n, e) => n + e.extra.amount, 0n) as
    Fils;
  const me = personFor(d, state.role);
  const flagged = new Set(warns.flatMap((w) => w.dates.map((x) =>
    `${w.employeeId}|${x}`)));
  const publish = (): void => act(publishOps(d, v, new Ids(
    state.shifts.nextN), doer(d, state.role, me), branchId, monday),
  rosterAudit(d, "time.roster-published", "{who} published the roster " +
      `for ${d.shifts.branch(branchId).name}.`, branchId, monday),
  "Published. Each person on the roster has been told.");
  const republish = (): void => act(republishOps(d, v, new Ids(
    state.shifts.nextN), doer(d, state.role, me), branchId, monday),
  rosterAudit(d, "time.roster-republished", "{who} told staff about " +
      `${String(pending.length)} changes after publishing.`, branchId,
  monday), "The people whose shift changed have been told.");
  return (
    <Frame where={p.where} scope={p.scope} title={t("swShifts.roTitle")}
      lede={t("swShifts.roLede")}
      actions={(
        <>
          <DownloadDoc doc={() => rosterDoc(d, v, branchId, monday,
            published)} filename={`roster-${branchId}-${monday}.pdf`} />
          {can && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setAuto(true)}>{t("swShifts.roAuto")}
            </button>
          )}
          {can && !published && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={publish}>{t("swShifts.roPublish")}</button>
          )}
          {can && published && pending.length > 0 && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={republish}>{t("swShifts.roTell", {
                count: pending.length })}</button>
          )}
        </>
      )}>
      <div className={css.stats}>
        <StatTile label={t("swShifts.roGaps")} value={gaps.length}
          icon={CircleAlert}
          href={shiftsHref("coverage", branchId, monday)} />
        <StatTile label={t("swShifts.roOverHrs")} value={overHours}
          icon={Clock}
          href={shiftsHref("reports", branchId, monday)} />
        <StatTile label={t("swShifts.roChecks")} value={warns.length}
          icon={ShieldCheck}
          href={shiftsHref("patterns", branchId, monday)} />
        <StatTile label={t("swShifts.roExtraDt")} icon={Banknote}
          value={<Explainable explanation={extraExplanation(
          `shifts:extra:${branchId}:${monday}`,
          t("swShifts.roExtraTitle"), `${d.shifts.branch(branchId).name}, ` +
          weekText(d, monday), extras)}>
          <Money value={extraTotal} size="md" tween={false} />
        </Explainable>} />
      </div>
      {auto && <AutoPanel v={v} branchId={branchId} monday={monday}
        onClose={() => setAuto(false)} />}
      {edit !== null && <EditCell {...edit} branchId={branchId}
        monday={monday} onClose={() => setEdit(null)} />}
      <div className={css.grid}>
      <Card pad="md" className={css.full}>
      <div className={`${s.scroll} ${css.gridScroll}`} role="region"
        tabIndex={0} aria-label={t("swShifts.roAria")}>
        <table className={s.grid}>
          <thead><tr><th scope="col">{t("swShifts.roColPerson")}</th>
            {week.map((x) => (
            <th key={x} scope="col">{d.shifts.lib.dayWord(x).slice(0, 7)}
            </th>))}</tr></thead>
          <tbody>
            {here.map((x) => (
              <tr key={x.id}>
                <th scope="row">{x.name}<br /><span className={s.muted}>
                  {d.shifts.roleWord[x.role]}</span></th>
                {week.map((date) => {
                  const c = v.rows.find((r) => r.employeeId === x.id)!
                    .cells.find((y) => y.date === date)!;
                  const key = `${x.id}|${date}`;
                  const face = <CellFace d={d} cell={c} here={branchId} />;
                  const attrs = { "data-kind": c.kind === "shift" ? "shift"
                    : c.kind, "data-flag": flagged.has(key),
                  "data-changed": changed.has(key) };
                  return (
                    <td key={date}>
                      {can ? (
                        <button type="button" className={s.cell} {...attrs}
                          onClick={() => setEdit({ id: x.id, date })}
                          aria-label={t("swShifts.roChange", { name: x.name,
                            day: d.shifts.lib.dayWord(date) })}>{face}
                        </button>
                      ) : <span className={s.cell} {...attrs}>{face}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={css.legend}>{t("swShifts.roLegend")}</p>
      </Card>
      <Card as="section" className={css.half} labelledBy="warn-h">
        <SectionHeader level={2} id="warn-h"
          title={t("swShifts.roChecksHead")} />
        {warns.length === 0 ? <p className={css.legend}>{t(
          "swShifts.roChecksNone")}</p> : (
          <ul className={css.rows}>
            {warns.map((w) => (
              <li key={w.id} className={css.row}>
                <a className={s.link} href={itemHref("shift-warning",
                  w.id)}>{w.text}</a>
                <span className={css.source}>{w.rule === null ? w.basis
                  : `${w.basis}: ${w.rule.id}, ${w.rule.note}, ` +
                    w.rule.status}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {state.shifts.log.some((c) => c.branchId === branchId &&
        week.includes(c.date)) && (
        <Card as="section" className={css.half} labelledBy="chg-h"
          informational>
          <SectionHeader level={2} id="chg-h" title={t("swShifts.roChgHead")} />
          <ul className={css.rows}>
            {state.shifts.log.filter((c) => c.branchId === branchId &&
              week.includes(c.date)).map((c) => (
              <li key={c.id} className={css.row}>
                {t("swShifts.roChgLine", { name: d.shifts.people.find(
                  (x) => x.id === c.employeeId)?.name ?? "",
                day: d.shifts.lib.dayWord(c.date),
                from: c.from === null ? t("swShifts.roOff")
                  : d.shifts.shifts.find((x) => x.id === c.from)?.label
                    ?? "",
                to: c.to === null ? t("swShifts.roOff")
                  : d.shifts.shifts.find((x) => x.id === c.to)?.label
                    ?? "" })}{" "}
                <span className={css.source}>{c.afterPublish ? (c.told
                  ? t("swShifts.roAfterTold") : t("swShifts.roAfterNot"))
                  : t("swShifts.roBefore")}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      </div>
    </Frame>
  );
}
