import { useState } from "react";
import { useDemo } from "../../demo/state";
import { formatDayMonth, formatMonth } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, StatusChip, type KitTone } from "../../ui/kit";
import { PageFoot, PageHead } from "../../ui/templates";
import { SalaryFile } from "../../tenant/say";
import { ruleOf } from "./data";
import s from "./rules.module.css";

function shift(ym: string, step: number): string {
  const [y = 0, m = 1] = ym.split("-").map(Number);
  const at = y * 12 + (m - 1) + step;
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}`;
}

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** The days of a month as ISO dates. */
function daysOf(ym: string): string[] {
  const [y = 0, m = 1] = ym.split("-").map(Number);
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const n = m === 2 && leap ? 29 : (MONTH_DAYS[m - 1] ?? 30);
  return Array.from({ length: n }, (_, i) =>
    `${ym}-${String(i + 1).padStart(2, "0")}`);
}

/** Day of the week of an ISO date, 0 for Sunday (no Date needed). */
function dowOf(iso: string): number {
  const [y0 = 0, m = 1, d = 1] = iso.split("-").map(Number);
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  const y = m < 3 ? y0 - 1 : y0;
  return (y + Math.floor(y / 4) - Math.floor(y / 100) +
    Math.floor(y / 400) + (t[m - 1] ?? 0) + d) % 7;
}

const LETTER = ["S", "M", "T", "W", "T", "F", "S"];

type Tone = "booked" | "waiting";

/** A step's tone as a kit status: a word and a mark, never colour alone. */
const KIT_TONE: Record<Tone, KitTone> = {
  booked: "positive", waiting: "attention",
};

/**
 * S15: the pay month as a calendar. The salary due date is the
 * rule's (secondary source).
 *
 * Visual v2: the month sits in one kit card: a day grid (scrolls
 * inside its own region; a phone shows the agenda instead) and the
 * month's agenda with each step's day, what and the tone's word.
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
  const at = (label: string, on: string): string =>
    t("swSetup.calAt", { label, date: formatDayMonth(on, lang) });
  const steps: { id: string; on: string; text: string; tone: Tone }[] = [
    { id: "cut", on: cal.cutOff, tone: "booked",
      text: at(t("swSetup.calCutOff"), cal.cutOff) },
    { id: "approve", on: cal.approveBy, tone: "booked",
      text: at(t("swSetup.calSignOff"), cal.approveBy) },
    { id: "file", on: cal.sifDue, tone: "booked",
      text: at(t("swSetup.calFileSent", { file: SalaryFile() }),
        cal.sifDue) },
    { id: "pay", on: cal.payday, tone: "booked",
      text: at(t("swSetup.calPayday"), cal.payday) },
    { id: "due", on: due, tone: "waiting",
      text: at(t("swSetup.calDue"), due) },
  ];
  const legend: Record<Tone, string> = {
    booked: t("swSetup.calLegendRun"), waiting: t("swSetup.calLegendDue"),
  };
  const days = daysOf(month);
  const first = days[0] ?? "";
  const last = days[days.length - 1] ?? "";
  const inMonth = steps.filter((x) => x.on >= first && x.on <= last)
    .sort((x, y) => x.on.localeCompare(y.on));
  const tones = [...new Set(inMonth.map((x) => x.tone))];
  const canMove = (step: -1 | 1): boolean => inRange(shift(month, step));
  return (
    <div className={s.page}>
      <PageHead title={t("swSetup.calTitle")}
        lede={t("swSetup.calLede", { month: formatMonth(run, lang) })}
        state={{ word: formatMonth(month, lang) }}
        meta={(
          <div className={s.nav} role="group"
            aria-label={formatMonth(month, lang)}>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => { if (canMove(-1)) setMonth(shift(month, -1)); }}
              disabled={!canMove(-1)}>{t("tpl.prevMonth")}</button>
            <span className={s.navLabel}>{formatMonth(month, lang)}</span>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => { if (canMove(1)) setMonth(shift(month, 1)); }}
              disabled={!canMove(1)}>{t("tpl.nextMonth")}</button>
          </div>
        )} />
      <Card as="section" pad="none" ariaLabel={t("swSetup.calTitle")}
        informational>
        {tones.length > 0 && (
          <ul className={s.legend} aria-label={formatMonth(month, lang)}>
            {tones.map((x) => (
              <li key={x}>
                <StatusChip tone={KIT_TONE[x]} quiet>{legend[x]}</StatusChip>
              </li>
            ))}
          </ul>
        )}
        <div className={s.calScroll} tabIndex={0} role="region"
          aria-label={`${t("swSetup.calTitle")}, ${formatMonth(month, lang)}`}>
          <table className={s.cal}>
            <thead>
              <tr>
                <th scope="col">
                  <span className="visually-hidden">{t("tpl.who")}</span>
                </th>
                {days.map((d) => (
                  <th key={d} scope="col"
                    data-weekend={dowOf(d) === 0 || dowOf(d) === 6}>
                    <span className={s.dow} aria-hidden="true">
                      {LETTER[dowOf(d)]}</span>
                    {Number(d.slice(8))}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {steps.map((x) => (
                <tr key={x.id}>
                  <th scope="row">{x.text}</th>
                  {days.map((d) => {
                    const hit = x.on === d;
                    return (
                      <td key={d} data-weekend={dowOf(d) === 0 ||
                        dowOf(d) === 6}
                      data-tone={hit ? x.tone : undefined}
                      data-start={hit} title={hit ? x.text : undefined}>
                        {hit && <span className="visually-hidden">
                          {x.text}</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className={s.agenda} aria-label={formatMonth(month, lang)}>
          {inMonth.length === 0 ? <li className={s.empty}>–</li>
            : inMonth.map((e) => (
              <li key={e.id}>
                <span className={s.day}>{Number(e.on.slice(8))}</span>
                <span className={s.agendaText}>
                  <span>{e.text}</span>
                </span>
                <StatusChip tone={KIT_TONE[e.tone]} quiet>
                  {legend[e.tone]}</StatusChip>
              </li>
            ))}
        </ul>
      </Card>
      <PageFoot />
    </div>
  );
}
