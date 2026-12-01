import { useId, useState } from "react";
import { formatMonth } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { MonthCalendar, type CalEvent } from "../../ui/templates";
import type { StructureData } from "./data";
import s from "./structure.module.css";
import { Rows } from "./ui";

const shift = (ym: string, step: number): string => {
  const [y, m] = ym.split("-").map(Number);
  const at = (y ?? 0) * 12 + (m ?? 1) - 1 + step;
  return `${Math.floor(at / 12)}-${String(at % 12 + 1).padStart(2, "0")}`;
};

/** T07: public holidays on a month view. Sample dates only. */
export function Holidays(p: { d: StructureData }) {
  const { d } = p;
  const { lang, t } = useLocale();
  const yearId = useId();
  const first = d.holidays[0]!.from.slice(0, 7);
  const last = d.holidays.at(-1)!.to.slice(0, 7);
  const [month, setMonth] = useState((d.nextHoliday ?? d.holidays[0]!)
    .from.slice(0, 7));
  const events: CalEvent[] = d.holidays.map((h) => ({ rowId: "hol",
    start: h.from, end: h.to, tone: "holiday", label: h.name }));
  const step = (n: -1 | 1): void => {
    const to = shift(month, n);
    if (to >= first && to <= last) setMonth(to);
  };
  return (
    <div>
      <MonthCalendar title={t("swSetup.hlTitle")}
        lede={t("swSetup.hlLede")}
        month={month} monthLabel={formatMonth(month, lang)}
        rows={[{ id: "hol", label: t("swSetup.hlRow") }]} events={events}
        onMonth={step} />
      <section className={`${s.below} ${s.twelve}`}
        aria-label={t("swSetup.hlAll")}>
        <Card as="section" labelledBy={yearId} pad="md"
          className={s.yearCard}>
          <SectionHeader id={yearId} title={t("swSetup.hlYear")} />
          <Rows label={t("swSetup.hlAll")} rows={d.holidays.map((h) => ({
            key: h.id, title: h.name,
            help: `${h.display.dates}, ${h.display.weekdays}`,
            value: (
              <StatusChip tone={h.state === "upcoming" ? "positive"
                : "neutral"}>
                {t("swSetup.hlWhen", { when: h.display.when,
                  days: h.display.workingDays })}</StatusChip>) }))} />
        </Card>
      </section>
    </div>
  );
}
