import { useLocale } from "../i18n/LocaleProvider";
import { dayText } from "../people/words";
import { Card } from "../ui/kit";
import { ReportPage } from "../ui/templates";
import mo from "./more/MoreV2.module.css";
import { useTimeData, useWho } from "./shared";
import { hm, W } from "./words";

/** T22, Attendance against shifts: late and absence for the month (RP). */
export function Against() {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const who = useWho();
  const sheets = t.sheets.filter((r) => who.visible.has(r.employeeId));
  const lates = sheets.reduce((n, r) => n + r.late.length, 0);
  const rows = sheets.map((r) => [who.name(r.employeeId),
    String(r.presentDays), hm(r.overtimeMinutes),
    hm(r.nightOvertimeMinutes),
    r.late.length === 0 ? tr("swShifts.agNone") : r.late.map((l) =>
      `${dayText(l.date, who.lang)} (${tr("swShifts.agMin", {
        count: l.minutes })})`).join(", "),
    r.unpaidDays === 0 ? tr("swShifts.agNone")
      : tr("swShifts.agDays", { count: r.unpaidDays })]);
  return (
    <Card pad="none" container className={mo.scroll}>
      <ReportPage title={tr("swShifts.agTitle")} period={W.october}
        figure={{ label: tr("swShifts.agLateFig"), value: String(lates) }}
        columns={[{ label: tr("swShifts.agColPerson") },
          { label: tr("swShifts.agColDays"), end: true },
          { label: tr("swShifts.agColOt"), end: true },
          { label: tr("swShifts.agColNight"), end: true },
          { label: tr("swShifts.agColLate") },
          { label: tr("swShifts.agColUnpaid"), end: true }]}
        rows={rows}
        note={tr("swShifts.agNote", { n: t.lateGraceMinutes })}
        csvName="attendance-against-shifts-2026-10.csv" />
    </Card>
  );
}
