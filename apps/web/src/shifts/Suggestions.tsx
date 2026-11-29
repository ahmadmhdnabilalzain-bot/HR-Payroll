import type { DemoData } from "../demo/data/types";
import type { Gap, Placement, Suggestion } from "../demo/data/shifts-types";
import type { Fils } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { item, type Op } from "../demo/shifts-state";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { itemHref } from "../item/href";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { useShiftsAct } from "./act";
import { extraExplanation } from "./explain";
import { buildView } from "./model";
import { doer, editOps, Ids, rosterAudit, shiftWord } from "./ops";
import s from "./shifts.module.css";

/** What a placement does: new warnings, extra pay, new gaps. */
export function PlacementNotes(p: { d: DemoData; pl: Placement;
  who: string }) {
  const { pl } = p;
  const money = pl.cost > 0n
    ? extraExplanation(`shifts:placement:${pl.extra.days[0]?.date ?? ""}`,
      "Extra pay this change causes", p.who, [{ name: p.who,
        extra: pl.extra }])
    : undefined;
  return (
    <ul className={s.why} aria-label="What this change does">
      {pl.added.length === 0 && pl.cost === 0n && pl.newGaps.length === 0
        && <li>No new warning, no extra pay, no new gap.</li>}
      {pl.added.map((w) => (
        <li key={w.id}>{w.text} <span className={s.source}>
          {w.rule === null ? w.basis : `${w.basis}: ${w.rule.id}`}</span>
        </li>
      ))}
      {pl.cost > 0n && (
        <li>Extra pay it causes: <Explainable explanation={money}>
          <Money value={pl.cost as Fils} size="sm" tween={false} />
        </Explainable> (overtime, or work on a rest day).</li>
      )}
      {pl.newGaps.length > 0 && (
        <li>It leaves {pl.newGaps.length} coverage {pl.newGaps.length === 1
          ? "gap" : "gaps"} that day.</li>
      )}
    </ul>
  );
}

const MODE: Record<Suggestion["mode"], string> = { "same-branch":
  "Same branch", loan: "A loan from another branch", "rest-day":
  "Rest-day work", "stay-longer": "Stays longer, overtime" };

/** The people who could fill a gap, and the one tap that does it. */
export function SuggestList(p: { gap: Gap; mayAct: boolean }) {
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const act = useShiftsAct();
  const { options, ruledOut } = d.shifts.lib.suggest(v.ctx, p.gap, 5);
  const name = (id: string): string => d.shifts.people.find((x) =>
    x.id === id)?.name ?? id;
  const monday = d.shifts.lib.mondayOf(p.gap.date);
  const me = personFor(d, state.role);
  const put = (o: Suggestion): void => {
    const ids = new Ids(state.shifts.nextN);
    const ops: Op[] = editOps(d, v, ids, doer(d, state.role, me),
      o.employeeId, p.gap.date, o.edit);
    const person = d.shifts.people.find((x) => x.id === o.employeeId)!;
    if (o.mode === "loan") {
      ops.push({ k: "push", f: "loans", v: item({ id: ids.take("ln"),
        employeeId: o.employeeId, fromBranch: person.branchId,
        toBranch: p.gap.branchId, from: p.gap.date, to: p.gap.date,
        note: `Cover for ${p.gap.label}.`, by: me,
        on: d.shifts.asOf }) });
    }
    act([...ops, ids.op()], rosterAudit(d, "time.gap-filled",
      `{who} put ${name(o.employeeId)} on the ${shiftWord(d, o.shiftId)} ` +
      `shift on ${d.shifts.lib.dayWord(p.gap.date)} to fill a gap.`,
    p.gap.branchId, monday), `${name(o.employeeId)} is on the ` +
      `${shiftWord(d, o.shiftId)} shift.`);
  };
  const makeOpen = (): void => {
    const ids = new Ids(state.shifts.nextN);
    const def = d.shifts.shifts.find((x) => x.id === (p.gap.from < 660
      ? "S-EARLY" : "S-DAY"))!;
    act([{ k: "push", f: "opens", v: item({ id: ids.take("os"),
      branchId: p.gap.branchId, date: p.gap.date, shiftId: def.id,
      role: p.gap.role, reason: d.shifts.lib.gapWords(p.gap),
      gapId: p.gap.id, by: me, on: d.shifts.asOf }) }, ids.op()],
    rosterAudit(d, "time.open-shift-made", "{who} opened a shift for " +
      `${d.shifts.lib.dayWord(p.gap.date)}.`, p.gap.branchId, monday),
    "Open shift made. People who can take it can claim it.");
  };
  return (
    <div className={s.panel}>
      {options.length === 0 ? <p>No one can fill this without breaking a
        rule or leaving another gap.</p> : (
        <ul className={s.list}>
          {options.map((o) => (
            <li key={o.employeeId} className={s.item}>
              <div className={s.itemHead}>
                <strong>{name(o.employeeId)}, {shiftWord(d, o.shiftId)}
                </strong>
                <span>{MODE[o.mode]}</span>
              </div>
              <ul className={s.why}>
                {o.why.map((x) => <li key={x}>{x}</li>)}
                <li>{o.remaining === 0 ? "Closes the gap."
                  : `${String(o.remaining)} hours still short.`}
                {o.cost > 0n && <> Extra pay <Money value={o.cost} size="sm"
                  tween={false} />.</>}</li>
              </ul>
              {p.mayAct && (
                <div className={s.row}>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    onClick={() => put(o)}>Put {name(o.employeeId)} on
                    this</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className={s.row}>
        {p.mayAct && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={makeOpen}>Make it an open shift</button>
        )}
        <a className={s.link} href={itemHref("shift-gap", p.gap.id)}>Open
          the record</a>
      </div>
      {ruledOut.length > 0 && (
        <details>
          <summary>{ruledOut.length} {ruledOut.length === 1 ? "person"
            : "people"} ruled out</summary>
          <ul className={s.why}>
            {ruledOut.map((r) => <li key={r.employeeId}>
              {name(r.employeeId)}: {r.why}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
