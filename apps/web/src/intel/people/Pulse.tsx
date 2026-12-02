import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import {
  isPulseDay,
  PULSE_GROUP_OF_DEPT,
  PULSE_QUESTION,
  PULSE_SCALE,
  tallyAnswers,
  weekday,
  weekOf,
} from "./data";
import { addDays } from "@payroll/engine";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { canReadGroups, mayAnswerPulse } from "./access";
import { Bar, css as s, dayText, NotAvailable, Notice } from "./parts";
import { useIntel, type Intel } from "./useIntel";

const flagKey = (week: string): string => `pulse-answered:${week}`;

/** This device remembers that it answered this week (never stored with
 * the answer, so the answer cannot be traced to a person). */
function answeredHere(week: string): boolean {
  try { return localStorage.getItem(flagKey(week)) !== null; } catch {
    return false;
  }
}

const rememberHere = (week: string): void => {
  try { localStorage.setItem(flagKey(week), "1"); } catch { /* none */ }
};

/**
 * `#/intel/pulse`: one tap on Fridays. The answer is stored with its
 * week and its group and nothing else: no person, no device. Results
 * show only for groups with at least the minimum number of answers,
 * and one more group is held back when a total would give a small one
 * away. A manager sees their own group, when it clears the minimum.
 */
export function PulsePage() {
  const i = useIntel();
  const { t } = useLocale();
  if (!i.is.settings.flags.pulse || i.viewer.role === "it") {
    return <NotAvailable />;
  }
  const week = weekOf(i.today, weekday);
  const latest = [...i.is.pulse].map((x) => x.week).sort().pop();
  const n = i.is.pulse.filter((x) => x.week === latest).length;
  return (
    <section className={s.page} aria-labelledby="pu-h">
      <PageHead id="pu-h" title={t("swIntelPeople.pulseTitle")}
        state={{ word: n === 0 ? t("swW2A.pulseStateNone")
          : t("swW2A.pulseStateAnswers", { count: n }) }}
        lede={t("swIntelPeople.pulseLede")}
        back={{ label: t("swIntelPeople.pulseBackHome"), href: "#/home" }} />
      {mayAnswerPulse(i.viewer) && <Ask i={i} week={week} />}
      {canReadGroups(i.viewer) && <Results i={i} />}
    </section>
  );
}

function Ask(p: { i: Intel; week: string }) {
  const { i, week } = p;
  const { t } = useLocale();
  const [done, setDone] = useState(answeredHere(week));
  const [v, setV] = useState(0);
  const dept = i.d.people.person(i.viewer.me)?.departmentId ?? "";
  // i18n-ok: group key of the data
  const group = PULSE_GROUP_OF_DEPT[dept] ?? "Head office";
  const friday = isPulseDay(i.today, weekday, i.is.settings.pulseWeekday);
  const nextFriday = addDays(week, 4);
  return (
    <Card as="section" labelledBy="pu-ask">
      <SectionHeader level={2} id="pu-ask" title={PULSE_QUESTION} />
      {done ? <p role="status">{t("swIntelPeople.pulseThanks")}</p>
        : !friday ? (
        <>
          <p className={s.muted}>{t("swIntelPeople.pulseOpensFriday",
            { date: dayText(nextFriday) })}</p>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => i.do({ type: "demo-day", day: nextFriday })}>
              {t("swIntelPeople.pulseDemoAsk")}</button>
          </div>
        </>) : (
        <>
          <div className={s.row} role="group"
            aria-label={t("swIntelPeople.pulseYourWeek")}>
            {PULSE_SCALE.map((x) => (
              <button key={x.value} type="button"
                aria-pressed={v === x.value}
                className={`${b.btn} ${b.secondary}`}
                onClick={() => setV(x.value)}>{x.label}</button>))}
          </div>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={v === 0} onClick={() => {
                i.do({ type: "pulse", week, group, value: v });
                rememberHere(week);
                setDone(true);
              }}>{t("swIntelPeople.pulseSend")}</button>
            <span className={s.muted}>{t("swIntelPeople.pulseOptional")}
            </span>
          </div>
        </>)}
      {i.is.demoDay !== null && <button type="button"
        className={`${b.btn} ${b.secondary}`}
        onClick={() => i.do({ type: "demo-day", day: null })}>
        {t("swIntelPeople.demoBack")}</button>}
    </Card>
  );
}

function Results(p: { i: Intel }) {
  const { i } = p;
  const { t } = useLocale();
  const min = i.is.settings.minGroup;
  const weeks = [...new Set(i.is.pulse.map((x) => x.week))].sort().reverse();
  const [pick, setPick] = useState(weeks[0] ?? "");
  const week = weeks.includes(pick) ? pick : (weeks[0] ?? "");
  const answers = i.is.pulse.filter((x) => x.week === week)
    .map((x) => ({ group: x.group, value: String(x.value) }));
  const ownDept = i.d.people.person(i.viewer.me)?.departmentId ?? "";
  const own = PULSE_GROUP_OF_DEPT[ownDept];
  const rows = tallyAnswers(answers, min, false).filter((g) =>
    i.viewer.role !== "manager" || g.group === own);
  return (
    <div className={s.section}>
      <div className={s.cardHead}>
        <h2 className={s.h2}>{t("swIntelPeople.pulseResultsHead")}</h2>
        <label className={s.field}>{t("swIntelPeople.pulseWeekOf")}
          <select className={s.input} value={week}
            onChange={(e) => setPick(e.target.value)}>
            {weeks.map((w) => <option key={w} value={w}>{dayText(w)}
            </option>)}
          </select></label>
      </div>
      {rows.length === 0 && <p className={s.muted}>
        {t("swIntelPeople.pulseNoAnswers")}</p>}
      {/* Information only, by design (data-static): a group's answers
        * never lead to who gave them, so the card opens nothing. */}
      {rows.map((g, n) => (
        <div key={g.group} data-static="">
        <Card as="section" labelledBy={`pu-g-${n}`}>
            <SectionHeader level={3} id={`pu-g-${n}`} title={g.group} />
            {g.hidden || g.counts === null || g.n === null ? (
              <p className={s.muted}>{g.why === "small"
                ? t("swIntelPeople.pulseFewer", { min })
                : t("swIntelPeople.pulseHeldBack")}</p>) : (
              <>
                {PULSE_SCALE.map((x) => (
                  <Bar key={x.value} label={x.label}
                    value={g.counts?.[String(x.value)] ?? 0} of={g.n ?? 0}
                    text={`${g.counts?.[String(x.value)] ?? 0}`} />))}
                <p className={s.muted}>
                  {t("swIntelPeople.pulseAnswers", { count: g.n })}</p>
              </>)}
          </Card>
        </div>))}
      <Notice title={t("swIntelPeople.pulseWhyTitle")}>
        {t("swIntelPeople.pulseWhyBody", { min })}</Notice>
    </div>
  );
}
