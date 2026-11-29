import { useState } from "react";
import type { Fils } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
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

/**
 * The branch roster for a week: people down the side, Monday to Sunday
 * across. A cell opens an editor that says what the change would do
 * before it is put on. The week's extra pay is shown, with how it was
 * worked out, before it is published. Publishing tells each person.
 */
export function Roster(p: { where: Where; scope: Scope }) {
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
    <Frame where={p.where} scope={p.scope} title="Shifts"
      lede={"Who works where, week by week. Patterns fill the weeks; " +
        "people's own days off and leave are respected; each change says " +
        "what it would do before you put it on."}
      actions={(
        <>
          <DownloadDoc doc={() => rosterDoc(d, v, branchId, monday,
            published)} filename={`roster-${branchId}-${monday}.pdf`} />
          {can && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setAuto(true)}>Automatic schedule</button>
          )}
          {can && !published && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={publish}>Publish this week</button>
          )}
          {can && published && pending.length > 0 && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={republish}>Tell staff about {pending.length}
              {" "}{pending.length === 1 ? "change" : "changes"}</button>
          )}
        </>
      )}>
      <dl className={s.strip}>
        <div><dd>{gaps.length}</dd><dt>coverage gaps this week</dt></div>
        <div><dd>{overHours}</dd><dt>hours over the most wanted</dt></div>
        <div><dd>{warns.length}</dd><dt>checks to look at</dt></div>
        <div><dd><Explainable explanation={extraExplanation(
          `shifts:extra:${branchId}:${monday}`, "Extra pay planned in " +
          "this week's roster", `${d.shifts.branch(branchId).name}, ` +
          weekText(d, monday), extras)}>
          <Money value={extraTotal} size="md" tween={false} />
        </Explainable></dd><dt>extra pay if published as it is</dt></div>
      </dl>
      {auto && <AutoPanel v={v} branchId={branchId} monday={monday}
        onClose={() => setAuto(false)} />}
      {edit !== null && <EditCell {...edit} branchId={branchId}
        monday={monday} onClose={() => setEdit(null)} />}
      <div className={s.scroll} role="region" tabIndex={0}
        aria-label="The week's roster, scrolls sideways">
        <table className={s.grid}>
          <thead><tr><th scope="col">Person</th>{week.map((x) => (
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
                          aria-label={`Change ${x.name}, ${d.shifts.lib
                            .dayWord(date)}`}>{face}</button>
                      ) : <span className={s.cell} {...attrs}>{face}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={s.muted}>A thick border means a check below applies to
        that day. A wavy underline is a change made after publishing.
        "Cannot work" is the person's own entry.</p>
      <section className={s.section} aria-labelledby="warn-h">
        <h2 className={s.h2} id="warn-h">Checks on this week</h2>
        {warns.length === 0 ? <p className={s.muted}>The rule pack and the
          company settings find nothing to say about this week.</p> : (
          <ul className={s.list}>
            {warns.map((w) => (
              <li key={w.id} className={s.item}>
                <a className={s.link} href={itemHref("shift-warning",
                  w.id)}>{w.text}</a>
                <span className={s.source}>{w.rule === null ? w.basis
                  : `${w.basis}: ${w.rule.id}, ${w.rule.note}, ` +
                    w.rule.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {state.shifts.log.some((c) => c.branchId === branchId &&
        week.includes(c.date)) && (
        <section className={s.section} aria-labelledby="chg-h">
          <h2 className={s.h2} id="chg-h">Changes this week</h2>
          <ul className={s.list}>
            {state.shifts.log.filter((c) => c.branchId === branchId &&
              week.includes(c.date)).map((c) => (
              <li key={c.id} className={s.item}>
                {d.shifts.people.find((x) => x.id === c.employeeId)?.name},
                {" "}{d.shifts.lib.dayWord(c.date)}: {c.from === null ? "off"
                  : d.shifts.shifts.find((x) => x.id === c.from)?.label}
                {" to "}{c.to === null ? "off" : d.shifts.shifts.find((x) =>
                  x.id === c.to)?.label}.{" "}
                <span className={s.source}>{c.afterPublish ? (c.told
                  ? "After publishing, staff told"
                  : "After publishing, staff not told yet")
                  : "Before publishing"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Frame>
  );
}
