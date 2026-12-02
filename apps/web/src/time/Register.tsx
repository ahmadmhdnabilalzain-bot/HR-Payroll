import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey, T } from "../i18n/t";
import { agreedFixes } from "../people/more/session";
import { useDevicePunchTabs } from "../devices/RegisterTab";
import { useReaderPunchTabs } from "../readersync/RegisterTab";
import type { DayRow, SheetRow } from "../demo/data/time-types";
import { dayText, type Tone } from "../people/words";
import { FilterList, RecordTabs } from "../ui/templates";
import { Card } from "../ui/kit";
import css from "./TimeList.module.css";
import { Outside } from "./Outside";
import { Status, useTimeData, useWho } from "./shared";
import s from "./time.module.css";
import { hm, W } from "./words";

const lateDays = (r: SheetRow, t: T): string => r.late.length === 0
  ? t("swShifts.rgNone") : t("swShifts.rgDays", { count: r.late.length });

/** T14, Attendance register: October, one row a person (LF). */
export function Register() {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const who = useWho();
  const rows = t.sheets.filter((r) => who.visible.has(r.employeeId));
  return (
    <Card pad="none" container className={css.card}>
    <FilterList title={tr("swShifts.rgTitle")}
      lede={tr("swShifts.rgLede", { month: W.october })}
      rows={rows} rowKey={(r) => r.employeeId}
      searchText={(r) => `${who.name(r.employeeId)} ` +
        who.jobOf(r.employeeId)}
      rowHref={(r) => hrefOf("time-off", "register", r.employeeId)}
      segments={[
        { id: "all", label: tr("swShifts.rgSegAll"), match: () => true },
        { id: "late", label: tr("swShifts.rgSegLate"),
          match: (r) => r.late.length > 0 },
        { id: "absent", label: tr("swShifts.rgSegAbsent"),
          match: (r) => r.unpaidDays > 0 },
        { id: "ot", label: tr("swShifts.rgSegOt"),
          match: (r) => r.overtimeMinutes > 0 },
      ]}
      columns={[
        { key: "n", label: tr("swShifts.rgColPerson"),
          render: (r) => who.name(r.employeeId) },
        { key: "d", label: tr("swShifts.rgColDaysIn"), end: true,
          render: (r) => tr("swShifts.rgOf", { n: r.presentDays,
            total: r.workingDays }) },
        { key: "w", label: tr("swShifts.rgColWorked"), end: true,
          render: (r) => hm(r.workedMinutes) },
        { key: "o", label: tr("swShifts.rgColOt"), end: true,
          render: (r) => hm(r.overtimeMinutes) },
        { key: "l", label: tr("swShifts.rgColLate"), end: true,
          render: (r) => lateDays(r, tr) },
        { key: "u", label: tr("swShifts.rgColUnpaid"), end: true,
          render: (r) => r.unpaidDays === 0 ? tr("swShifts.rgNone")
            : tr("swShifts.rgDays", { count: r.unpaidDays }) },
      ]}
      empty={tr("swShifts.rgEmpty")} />
    </Card>
  );
}

const DAY: Record<DayRow["state"], [MessageKey, Tone]> = {
  present: ["swShifts.rgIn", "ok"], leave: ["swShifts.rgOnLeave", "neutral"],
  "absent-unpaid": ["swShifts.rgAbsentUnpaid", "danger"],
};

/** One person's month: summary, then each day and the late arrivals. */
export function RegisterRecord(q: { id: string }) {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const who = useWho();
  const { state } = useDemo();
  const fixes = agreedFixes(state, q.id);
  // Punches matched from attendance devices (none in the default story).
  const deviceTabs = useDevicePunchTabs(q.id);
  const readerTabs = useReaderPunchTabs(q.id);
  const sheet = t.sheets.find((x) => x.employeeId === q.id);
  if (sheet === undefined || !who.visible.has(q.id)) return <Outside />;
  const days = t.days.filter((d) => d.employeeId === q.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <Card pad="none" container className={css.card}>
    <RecordTabs title={who.name(q.id)}
      lede={tr("swShifts.rgRecLede", { job: who.jobOf(q.id),
        month: W.october })}
      back={{ label: tr("swShifts.rgTitle"),
        href: hrefOf("time-off", "register") }}
      stats={[
        { label: tr("swShifts.rgColDaysIn"), value: tr("swShifts.rgOf", {
          n: sheet.presentDays, total: sheet.workingDays }) },
        { label: tr("swShifts.rgColWorked"),
          value: hm(sheet.workedMinutes) },
        { label: tr("swShifts.rgColOt"),
          value: hm(sheet.overtimeMinutes) },
      ]}
      tabs={[
        { id: "days", label: tr("swShifts.rgTabDays"), render: () => (
          <Card pad="none" container>
            <ul className={s.dayList} aria-label={tr("swShifts.rgTabDays")}>
              <li className={`${s.dayRow} ${s.dayHead}`} aria-hidden="true">
                <span>{tr("swShifts.rgHDay")}</span>
                <span>{tr("swShifts.rgHStatus")}</span>
                <span className={s.num}>{tr("swShifts.rgHIn")}</span>
                <span className={s.num}>{tr("swShifts.rgHOut")}</span>
                <span className={s.num}>{tr("swShifts.rgColWorked")}</span>
              </li>
              {days.map((d) => {
                const fix = fixes.find((f) => f.date === d.date);
                return (
                <li key={d.date} className={s.dayRow}>
                  <span>{dayText(d.date, who.lang)}</span>
                  {fix === undefined
                    ? <Status tone={DAY[d.state][1]}>{tr(DAY[d.state][0])}
                    </Status>
                    : <Status tone="ok">{tr("swShifts.rgFixed")}</Status>}
                  <span className={s.num}>{fix !== undefined &&
                    fix.part !== "absent" && fix.part !== "out"
                    ? fix.clockIn : d.clockIn ?? "–"}</span>
                  <span className={s.num}>{fix !== undefined &&
                    fix.part !== "absent" && fix.part !== "in"
                    ? fix.clockOut : d.clockOut ?? "–"}</span>
                  <span className={s.num}>{hm(d.workedMinutes)}</span>
                </li>
                );
              })}
            </ul>
          </Card>) },
        ...(fixes.length === 0 ? [] : [{ id: "fixes",
          label: tr("swShifts.rgFixesTab", { n: fixes.length }),
          render: () => (
          <div className={s.picker}>
            <p className={s.note}>{tr("swShifts.rgFixesNote")}</p>
            <Card pad="none" container>
              <ul className={s.dayList}
                aria-label={tr("swShifts.rgFixesAria")}>
                {fixes.map((f) => (
                  <li key={f.id} className={s.dayRow}>
                    <span>{dayText(f.date, who.lang)}</span>
                    <Status tone="ok">{tr("swShifts.rgAgreed")}</Status>
                    <span className={s.num}>{f.part === "absent"
                      ? tr("swShifts.rgAbsentDay") : tr("swShifts.rgRange", {
                        from: f.clockIn, to: f.clockOut })}
                    </span>
                    <span>{f.reason}</span>
                  </li>))}
              </ul>
            </Card>
          </div>) }]),
        ...deviceTabs,
        ...readerTabs,
        { id: "late", label: tr("swShifts.rgLateTab"), render: () => (
          <div className={s.picker}>
            <p className={s.note}>
              {tr("swShifts.rgLateNote", { n: t.lateGraceMinutes })}
            </p>
            {sheet.late.length === 0 && sheet.unpaidDays === 0 ? (
              <p className={s.muted}>{tr("swShifts.rgNoLate")}</p>
            ) : (
              <Card pad="none" container>
                <ul className={s.dayList}
                  aria-label={tr("swShifts.rgLateTab")}>
                  {sheet.late.map((l) => (
                    <li key={l.date} className={s.dayRow}>
                      <span>{dayText(l.date, who.lang)}</span>
                      <Status tone="warn">{tr("swShifts.rgLateStatus")}</Status>
                      <span className={s.num}>{tr("swShifts.rgMinutes", {
                        count: l.minutes })}</span>
                    </li>
                  ))}
                  {days.filter((d) => d.state === "absent-unpaid").map((d) => (
                    <li key={d.date} className={s.dayRow}>
                      <span>{dayText(d.date, who.lang)}</span>
                      <Status tone="danger">{tr("swShifts.rgAbsentUnpaid")}
                      </Status>
                      <span className={s.num}>{tr("swShifts.rgDayNotPaid")}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>) },
      ]} />
    </Card>
  );
}
