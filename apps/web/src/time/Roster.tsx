import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { mayOpen } from "../nav/registry";
import { LinkItem } from "../ui/RowLink";
import type { TimeData } from "../demo/data/time-types";
import { dayText, rangeText } from "../people/words";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { FilterList, PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { Status, useTimeData, useWho } from "./shared";
import css from "./TimeList.module.css";
import s from "./time.module.css";
import r from "./Roster.module.css";
import { Footnote } from "../components/explain";

const DOW = ["S", "M", "T", "W", "T", "F", "S"];
// Day of the week of a date (0 is Sunday). 1 January 1970 was a
// Thursday, so the days since then, counted from Thursday, give it.
const dow = (iso: string): number => {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return (Math.floor(Date.UTC(y, m - 1, d) / 86400000) + 4) % 7;
};

/** Short letters for the shifts: initials, longer only when two clash. */
function lettersOf(shifts: { id: string; label: string }[]):
  Map<string, string> {
  const out = new Map<string, string>();
  const used = new Set<string>();
  for (const x of shifts) {
    const words = x.label.split(/\s+/).filter(Boolean);
    const tries = [words[0]?.[0] ?? "?",
      words.map((w) => w[0]).join("").slice(0, 2),
      x.label.slice(0, 2), x.id.slice(-2)].map((w) => w.toUpperCase());
    const pick = tries.find((w) => !used.has(w)) ?? x.id;
    used.add(pick);
    out.set(x.id, pick);
  }
  return out;
}

/**
 * T20, Shifts and rosters: the two planned weeks by person. Names down
 * the side (they stay put while the days scroll), 14 day columns under
 * each week's state (published or draft, as Planning decides it), a
 * shift as its short letter (the key under the lede), rest days shaded
 * and leave as a hatched cell with the word. The demo's day is marked
 * when it falls in the plan.
 */
export function Roster() {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const who = useWho();
  const { state } = useDemo();
  // A shift has no page of its own: its card opens the planned weeks.
  const plan = mayOpen(state.role, { section: "time-off",
    rest: ["schedules"] }) ? hrefOf("time-off", "schedules") : undefined;
  const rows = t.roster.filter((r) => who.visible.has(r.employeeId));
  const shift = (id: string | null) => t.shifts.find((x) => x.id === id);
  const letters = lettersOf(t.shifts);
  const first = t.rosterDays[0]?.iso ?? "";
  const last = t.rosterDays.at(-1)?.iso ?? "";
  const weeks = weeksOf(t).map((w) => ({ ...w,
    published: !w.draft || state.timeDecided[w.id] !== undefined }));
  const weekOf = (iso: string) => weeks.find((w) => w.from <= iso &&
    iso <= w.to);
  const today = t.asOf >= first && t.asOf <= last ? t.asOf : null;
  return (
    <div className={tpl.page}>
      <PageHead title={tr("swShifts.trTitle")}
        lede={tr("swShifts.trLede", {
          range: rangeText(first, last, who.lang) })}
        meta={(
          <ul className={s.key} aria-label={tr("swShifts.trKeyAria")}>
            {t.shifts.map((x) => (
              <li key={x.id}><span className={s.keyCell}>
                {letters.get(x.id)}</span>{x.label}, {x.hours}</li>
            ))}
            <li><span className={s.keyCell} data-tone="rest" />{tr(
              "swShifts.trRest")}</li>
            <li><span className={s.keyCell} data-tone="booked">{tr(
              "swShifts.trLeave")}</span>{tr("swShifts.trLeaveBooked")}
            </li>
            <li><span className={s.keyCell} data-tone="waiting">{tr(
              "swShifts.trWaiting")}</span>{tr("swShifts.trLeaveWaiting")}
            </li>
          </ul>
        )} />
      <Card pad="none" container className={r.gridCard}>
      <div className={s.gridScroll} tabIndex={0} role="region"
        aria-label={tr("swShifts.trAria")}>
        <table className={s.grid}>
          <colgroup>
            <col className={s.nameCol} />
            {t.rosterDays.map((d) => <col key={d.iso} />)}
          </colgroup>
          <thead>
            <tr className={s.weekRow}>
              <td />
              {weeks.map((w) => (
                <th key={w.id} scope="colgroup" colSpan={7}
                  data-draft={!w.published}>
                  <span className={s.weekText}>
                    {rangeText(w.from, w.to, who.lang)}</span>
                  {w.published ? <StatusChip tone="positive">{tr(
                    "swShifts.trPublished")}</StatusChip>
                    : <StatusChip tone="attention">{tr("swShifts.trDraft")}
                    </StatusChip>}
                </th>
              ))}
            </tr>
            <tr>
              <th scope="col"><span className="visually-hidden">{tr(
                "swShifts.trWho")}</span></th>
              {t.rosterDays.map((d) => (
                <th key={d.iso} scope="col"
                  data-draft={weekOf(d.iso)?.published === false}
                  data-today={d.iso === today}
                  data-weekend={[0, 6].includes(dow(d.iso))}>
                  <span aria-hidden="true">{DOW[dow(d.iso)]}</span>
                  {Number(d.iso.slice(8))}
                  {d.iso === today && (
                    <span className="visually-hidden">{tr("swShifts.trToday")}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.employeeId}>
                <th scope="row"><a href={hrefOf("people", r.employeeId)}>
                  {who.name(r.employeeId)}</a></th>
                {r.cells.map((c) => {
                  const sh = shift(c.shiftId);
                  const tone = c.kind === "shift" ? "shift"
                    : c.kind === "rest" ? "rest"
                      : c.pending ? "waiting" : "booked";
                  const label = c.kind === "shift" && sh !== undefined
                    ? `${sh.label}, ${sh.hours}` : c.kind === "rest"
                      ? tr("swShifts.trRest") : c.pending
                        ? tr("swShifts.trLeaveWaiting")
                        : tr("swShifts.trLeave");
                  const shown = c.kind === "shift"
                    ? letters.get(c.shiftId ?? "") ?? ""
                    : c.kind === "leave" ? c.pending
                      ? tr("swShifts.trWaiting") : tr("swShifts.trLeave")
                      : "";
                  return (
                    <td key={c.date} data-tone={tone} title={label}
                      data-today={c.date === today}>
                      <span aria-hidden="true">{shown}</span>
                      <span className="visually-hidden">{label}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </Card>
      <Card as="section" labelledBy="shifts-title" pad="md" className={s.block}>
        <SectionHeader level={2} id="shifts-title"
          title={tr("swShifts.trShifts")} />
        <ul className={r.shifts}>
          {t.shifts.map((x) => (
            <LinkItem key={x.id} className={s.shiftCard}
              href={plan} label={`${x.label}, ${x.hours}`}>
              <Card variant="flat" pad="md" className={s.shiftBody}>
                <strong><span className={s.keyCell}>{letters.get(x.id)}
                </span>{x.label}</strong>
                <span>{x.hours}</span>
                <span className={s.muted}>{tr("swShifts.trBreak", {
                  text: x.breakText })}</span>
              </Card>
            </LinkItem>
          ))}
        </ul>
      </Card>
      <Footnote />
    </div>
  );
}

interface Week {
  id: string;
  from: string;
  to: string;
  draft: boolean;
}

function weeksOf(t: TimeData): Week[] {
  const days = t.rosterDays;
  return [0, 7].filter((i) => days[i] !== undefined).map((i) => ({
    id: `roster-${days[i]?.iso ?? ""}`, from: days[i]?.iso ?? "",
    to: days[i + 6]?.iso ?? "", draft: days[i]?.status === "draft" }));
}

/** T21, Roster planning: week by week, with the engine's checks (LF). */
export function Plan() {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const { state, dispatch } = useDemo();
  const who = useWho();
  const toast = useToast();
  const inWeek = (w: Week, d: string): boolean => w.from <= d && d <= w.to;
  const publish = (w: Week) => (): void => {
    dispatch({ type: "time-decide", id: w.id, verdict: "accept",
      by: who.me });
    toast.show(tr("swShifts.tpToast"),
      () => dispatch({ type: "time-undo", id: w.id }));
  };
  return (
    <Card pad="none" container className={css.card}>
    <FilterList title={tr("swShifts.tpTitle")}
      lede={tr("swShifts.tpLede")}
      rows={weeksOf(t)} rowKey={(w) => w.id}
      columns={[
        { key: "w", label: tr("swShifts.tpColWeek"), render: (w) =>
          rangeText(w.from, w.to, who.lang) },
        { key: "s", label: tr("swShifts.tpColStatus"), render: (w) => {
          const made = state.timeDecided[w.id];
          return made !== undefined ? (
            <Status tone="done">{tr("swShifts.trPublished")}</Status>
          ) : w.draft ? <Status tone="warn">{tr("swShifts.trDraft")}
          </Status> : <Status tone="ok">{tr("swShifts.trPublished")}
          </Status>;
        } },
        { key: "p", label: tr("swShifts.tpColOnShift"), end: true,
          render: (w) => tr("swShifts.tpPeople", {
            count: t.roster.filter((r) => r.cells.some((c) =>
              c.kind === "shift" && inWeek(w, c.date))).length }) },
        { key: "l", label: tr("swShifts.tpColLeave"), end: true,
          render: (w) =>
          String(t.roster.reduce((n, r) => n + r.cells.filter((c) =>
            c.kind === "leave" && inWeek(w, c.date)).length, 0)) },
        { key: "c", label: tr("swShifts.tpColChecks"), end: true,
          render: (w) => {
          const n = t.rosterChecks.filter((c) => c.dates.some((d) =>
            inWeek(w, d))).length;
          return n === 0 ? tr("swShifts.tpNothing")
            : tr("swShifts.tpFlags", { count: n });
        } },
        { key: "a", label: tr("swShifts.tpColAction"), end: true,
          render: (w) => {
          const made = state.timeDecided[w.id];
          if (made !== undefined) {
            return (
              <span className={s.inline}>
                <span className={`${s.muted} ${s.wrap}`}>
                  {tr("swShifts.tpPublishedBy", { name: who.name(made.by),
                    job: who.jobOf(made.by), day: dayText(t.asOf,
                      who.lang) })}
                </span>
                <button type="button" className={`${b.btn} ${b.quiet} `
                  + s.rowBtn} onClick={() => dispatch({ type: "time-undo",
                    id: w.id })}>{tr("swShifts.tpUndo")}</button>
              </span>
            );
          }
          return w.draft ? (
            <button type="button" className={`${b.btn} ${b.primary} `
              + s.rowBtn} onClick={publish(w)}>{tr("swShifts.tpPublishWeek")}
            </button>
          ) : null;
        } },
      ]}
      empty={tr("swShifts.tpEmpty")} />
    </Card>
  );
}
