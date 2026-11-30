import { useState } from "react";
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
import { Empty, PageHead } from "../../ui/templates";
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
  if (!i.is.settings.flags.pulse || i.viewer.role === "it") {
    return <NotAvailable />;
  }
  const week = weekOf(i.today, weekday);
  const latest = [...i.is.pulse].map((x) => x.week).sort().pop();
  const n = i.is.pulse.filter((x) => x.week === latest).length;
  return (
    <section className={s.page} aria-labelledby="pu-h">
      <PageHead id="pu-h" title="Weekly pulse"
        state={{ word: n === 0 ? "No answers yet"
          : `${String(n)} ${n === 1 ? "answer" : "answers"}` }}
        lede={"One tap on Fridays. Answers are anonymous and shown only " +
          "for groups of five or more. There is no view of one person."}
        back={{ label: "Home", href: "#/home" }} />
      {mayAnswerPulse(i.viewer) && <Ask i={i} week={week} />}
      {canReadGroups(i.viewer) && <Results i={i} />}
    </section>
  );
}

function Ask(p: { i: Intel; week: string }) {
  const { i, week } = p;
  const [done, setDone] = useState(answeredHere(week));
  const [v, setV] = useState(0);
  const dept = i.d.people.person(i.viewer.me)?.departmentId ?? "";
  const group = PULSE_GROUP_OF_DEPT[dept] ?? "Head office";
  const friday = isPulseDay(i.today, weekday, i.is.settings.pulseWeekday);
  const nextFriday = addDays(week, 4);
  return (
    <div className={s.card}>
      <h2 className={s.cardTitle}>{PULSE_QUESTION}</h2>
      {done ? <p role="status">Thank you. Your answer is counted with the
        others and is not kept with your name.</p> : !friday ? (
        <>
          <p className={s.muted}>The pulse opens on Friday
            ({dayText(nextFriday)}). It is optional.</p>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => i.do({ type: "demo-day", day: nextFriday })}>
              Demo: ask as if today were Friday</button>
          </div>
        </>) : (
        <>
          <div className={s.row} role="group" aria-label="Your week">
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
              }}>Send</button>
            <span className={s.muted}>Optional. Counted with your group
              only.</span>
          </div>
        </>)}
      {i.is.demoDay !== null && <button type="button"
        className={`${b.btn} ${b.secondary}`}
        onClick={() => i.do({ type: "demo-day", day: null })}>
        Demo: back to the real day</button>}
    </div>
  );
}

function Results(p: { i: Intel }) {
  const { i } = p;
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
        <h2 className={s.h2}>Results by group</h2>
        <label className={s.field}>Week of
          <select className={s.input} value={week}
            onChange={(e) => setPick(e.target.value)}>
            {weeks.map((w) => <option key={w} value={w}>{dayText(w)}
            </option>)}
          </select></label>
      </div>
      {rows.length === 0 && <p className={s.muted}>No answers for this week
        in your group.</p>}
      {/* Information only, by design (data-static): a group's answers
        * never lead to who gave them, so the card opens nothing. */}
      {rows.map((g) => (
        <div key={g.group} className={s.card} data-static="">
          <h3 className={s.cardTitle}>{g.group}</h3>
          {g.hidden || g.counts === null || g.n === null ? (
            <p className={s.muted}>{g.why === "small" ? `Fewer than ${min}` +
              " answers: not shown." : "Held back so a small group cannot " +
              "be worked out from the total."}</p>) : (
            <>
              {PULSE_SCALE.map((x) => (
                <Bar key={x.value} label={x.label}
                  value={g.counts?.[String(x.value)] ?? 0} of={g.n ?? 0}
                  text={`${g.counts?.[String(x.value)] ?? 0}`} />))}
              <p className={s.muted}>{g.n} answers.</p>
            </>)}
        </div>))}
      <Notice title="Why some groups are hidden">A group needs at least
        {" "}{min} answers to be shown. No company total is shown beside
        the groups, so a hidden group cannot be worked out from it.
      </Notice>
    </div>
  );
}
