import { useState } from "react";
import { useDemo } from "../../demo/state";
import { formatDayMonth, formatMonth } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { MonthCalendar, type CalEvent } from "../../ui/templates";
import { ruleOf } from "./data";
import { SalaryFile } from "../../tenant/say";

function shift(ym: string, step: number): string {
  const [y = 0, m = 1] = ym.split("-").map(Number);
  const at = y * 12 + (m - 1) + step;
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}`;
}

/**
 * S15: the pay month as a calendar. The salary due date is the
 * rule's (secondary source).
 */
export function PayCalendar() {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const run = data.headline().runMonth;
  const [month, setMonth] = useState(run);
  const cal = data.payCalendar();
  // The run month and the one after it (the salary falls due then).
  const inRange = (ym: string): boolean => ym >= run && ym <= shift(run, 1);
  const dueDay = Number(ruleOf("ae-deadlines", "wpsDueDayOfNextMonth").raw);
  const due = `${shift(run, 1)}-${String(dueDay).padStart(2, "0")}`;
  const steps: { id: string; label: string; on: string;
    tone: CalEvent["tone"] }[] = [
    { id: "cut", label: t("swSetup.calCutOff"), on: cal.cutOff,
      tone: "booked" },
    { id: "approve", label: t("swSetup.calSignOff"), on: cal.approveBy,
      tone: "booked" },
    { id: "file", label: t("swSetup.calFileSent", { file: SalaryFile() }),
      on: cal.sifDue,
      tone: "booked" },
    { id: "pay", label: t("swSetup.calPayday"), on: cal.payday,
      tone: "booked" },
    { id: "due", label: t("swSetup.calDue"), on: due,
      tone: "waiting" },
  ];
  return (
    <MonthCalendar title={t("swSetup.calTitle")}
      lede={t("swSetup.calLede", { month: formatMonth(run, lang) })}
      month={month} monthLabel={formatMonth(month, lang)}
      rows={steps.map((x) => ({ id: x.id,
        label: t("swSetup.calAt", { label: x.label,
          date: formatDayMonth(x.on, lang) }) }))}
      events={steps.map((x) => ({ rowId: x.id, start: x.on, end: x.on,
        tone: x.tone, label: t("swSetup.calAt", { label: x.label,
          date: formatDayMonth(x.on, lang) }) }))}
      legend={{ booked: t("swSetup.calLegendRun"),
        waiting: t("swSetup.calLegendDue") }}
      canMove={(step) => inRange(shift(month, step))}
      onMonth={(step) => {
        const next = shift(month, step);
        if (inRange(next)) setMonth(next);
      }} />
  );
}
