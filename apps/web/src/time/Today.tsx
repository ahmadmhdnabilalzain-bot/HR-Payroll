import { hrefOf } from "../demo/route";
import type { TimeData } from "../demo/data/time-types";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { dayText, type Tone } from "../people/words";
import { FilterList } from "../ui/templates";
import { Card } from "../ui/kit";
import css from "./TimeList.module.css";
import { Status, useTimeData, useWho } from "./shared";

type Kind = "in" | "late" | "leave" | "absent" | "none";

export interface TodayRow {
  id: string;
  kind: Kind;
  clockIn: string | null;
  clockOut: string | null;
  source: string;
}

const WORD: Record<Kind, [MessageKey, Tone]> = {
  in: ["swShifts.tdIn", "ok"], late: ["swShifts.tdLate", "warn"],
  leave: ["swShifts.tdOnLeave", "neutral"],
  absent: ["swShifts.tdAbsent", "danger"],
  none: ["swShifts.tdNone", "warn"],
};

/** Everyone on the payroll today, with what the clock says. */
export function todayRows(t: TimeData, visible: Set<string>): TodayRow[] {
  return t.activeToday.filter((id) => visible.has(id)).map((id) => {
    const day = t.days.find((d) => d.employeeId === id && d.date === t.asOf);
    const punch = t.punches.find((x) => x.employeeId === id &&
      x.date === t.asOf);
    const late = t.sheets.find((s) => s.employeeId === id)
      ?.late.some((l) => l.date === t.asOf) === true;
    const kind: Kind = day === undefined ? "none"
      : day.state === "leave" ? "leave"
        : day.state === "absent-unpaid" ? "absent"
          : late ? "late" : "in";
    return { id, kind, clockIn: day?.clockIn ?? null,
      clockOut: day?.clockOut ?? null, source: punch?.source ?? "" };
  });
}

/** People not in and not on leave: what needs a look today. */
export const needsLook = (r: TodayRow): boolean =>
  r.kind === "absent" || r.kind === "none" || r.kind === "late";

/** T10, Attendance today (LF). */
export function Today() {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const who = useWho();
  const rows = todayRows(t, who.visible);
  const inCount = rows.filter((r) => r.kind === "in" || r.kind === "late")
    .length;
  const dash = "–";
  return (
    <Card pad="none" container className={css.card}>
    <FilterList title={tr("swShifts.tdTitle")}
      lede={tr("swShifts.tdLede", { n: inCount, total: rows.length,
        day: dayText(t.asOf, who.lang) })}
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${who.name(r.id)} ${who.jobOf(r.id)}`}
      rowHref={(r) => hrefOf("people", r.id)}
      segments={[
        { id: "all", label: tr("swShifts.tdSegAll"), match: () => true },
        { id: "look", label: tr("swShifts.tdSegLook"), match: needsLook },
        { id: "in", label: tr("swShifts.tdSegIn"), match: (r) =>
          r.kind === "in" || r.kind === "late" },
        { id: "leave", label: tr("swShifts.tdSegLeave"),
          match: (r) => r.kind === "leave" },
      ]}
      columns={[
        { key: "n", label: tr("swShifts.tdColPerson"),
          render: (r) => who.name(r.id) },
        { key: "s", label: tr("swShifts.tdColStatus"), render: (r) => (
          <Status tone={WORD[r.kind][1]}>{tr(WORD[r.kind][0])}</Status>) },
        { key: "i", label: tr("swShifts.tdColIn"), end: true,
          render: (r) => r.clockIn ?? dash },
        { key: "o", label: tr("swShifts.tdColOut"), end: true,
          render: (r) => r.clockOut ?? dash },
        { key: "w", label: tr("swShifts.tdColWhere"),
          render: (r) => r.source || dash },
      ]}
      empty={tr("swShifts.tdEmpty")}
    />
    </Card>
  );
}

