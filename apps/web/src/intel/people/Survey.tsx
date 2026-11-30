import { useState, type ReactNode } from "react";
import {
  ALUMNI_CONSENT,
  SURVEY_GROUP_OF_DEPT,
  SURVEY_REASONS,
  tallyAnswers,
  type Alumnus,
} from "./data";
import b from "../../ui/button.module.css";
import { Empty, PageHead } from "../../ui/templates";
import { canSurvey } from "./access";
import { Bar, css as s, dayText, ihref, NotAvailable, Notice, OutsideFrame,
  Strip } from "./parts";
import { jobKeyOf } from "./source";
import { useIntel, type Intel } from "./useIntel";

const reasonWord = (id: string): string =>
  SURVEY_REASONS.find((r) => r.id === id)?.label ?? id;

const newToken = (): string => {
  const a = new Uint8Array(8);
  globalThis.crypto.getRandomValues(a);
  return `sv-${Array.from(a, (x) => x.toString(16).padStart(2, "0"))
    .join("")}`;
};

/**
 * `#/intel/survey`: the follow-up survey, for HR. Consent is recorded
 * at exit (it is the leaver's choice, with the wording shown). Results
 * are aggregates: a group with fewer answers than the minimum is not
 * shown, and with a total shown beside the groups one more is held back
 * so the small one cannot be worked out.
 */
export function SurveyPage() {
  const i = useIntel();
  const may = canSurvey(i.viewer) || i.viewer.role === "gm";
  if (!i.is.settings.flags["exit.survey"] || !may) return <NotAvailable />;
  const min = i.is.settings.minGroup;
  const groups = tallyAnswers(i.is.surveyAnswers, min, true);
  const all = i.is.surveyAnswers.length;
  const overall = SURVEY_REASONS.map((r) => ({ r, n: i.is.surveyAnswers
    .filter((a) => a.value === r.id).length }));
  const leavers = i.d.moves.leavers();
  return (
    <section className={s.page} aria-labelledby="sv-h">
      <PageHead id="sv-h" title="Exit follow-up survey"
        state={{ word: `${String(all)} ${all === 1 ? "answer"
          : "answers"}` }}
        lede={"Thirty days after the last day, with the leaver's consent " +
          "given at exit. HR sees groups, never a single answer."}
        back={{ label: "Joining and leaving",
          href: "#/people/moves/leavers" }} />
      <Strip items={[["Answers so far", all],
        ["Consents given", Object.values(i.is.surveyConsent)
          .filter((c) => c.yes).length],
        ["Surveys waiting", i.is.surveyLinks.filter((l) => !l.used).length]]}
      />
      <div className={s.section}>
        <h2 className={s.h2}>Why people left</h2>
        {all < min ? <p className={s.muted}>Fewer than {min} answers: not
          shown.</p> : overall.map(({ r, n }) => (
          <Bar key={r.id} label={r.label} value={n} of={all}
            text={`${n} of ${all}`} />))}
      </div>
      <div className={s.section}>
        <h2 className={s.h2}>By group</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">Answers by group</caption>
            <thead><tr><th scope="col">Group</th>
              <th scope="col">Answers</th>
              <th scope="col">Most common reason</th></tr></thead>
            <tbody>
              {groups.map((g) => {
                const top = g.counts === null ? undefined : Object.entries(
                  g.counts).sort((x, y) => y[1] - x[1])[0];
                return (
                  <tr key={g.group}>
                    <td>{g.group}</td>
                    <td>{g.hidden ? "Not shown" : g.n}</td>
                    <td>{g.hidden ? (g.why === "small" ? `Fewer than ${min}`
                      : "Held back so a small group cannot be worked out")
                      : top === undefined ? "" : reasonWord(top[0])}</td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className={s.section}>
        <h2 className={s.h2}>Consent at exit</h2>
        <p className={s.muted}>Asked of each leaver on or before the last
          day. The wording is the leaver's to read.</p>
        {leavers.length === 0 ? <p className={s.muted}>Nobody is leaving.
        </p> : leavers.map((l) => <Consent key={l.employeeId} i={i}
          l={{ id: l.employeeId, name: l.personName,
            lastDay: l.lastWorkingDay.iso }} />)}
      </div>
    </section>
  );
}

function Consent(p: { i: Intel;
  l: { id: string; name: string; lastDay: string } }) {
  const { i, l } = p;
  const done = i.is.surveyConsent[l.id];
  const link = i.is.surveyLinks.find((x) => x.employeeId === l.id);
  const [survey, setSurvey] = useState(false);
  const [alumni, setAlumni] = useState(false);
  const person = i.d.people.person(l.id);
  const st = i.is.settings;
  if (done !== undefined) {
    const al = i.is.alumni.find((a) => a.id === `al-${l.id}`);
    return (
      <div className={s.card}>
        <div className={s.cardHead}>
          <h3 className={s.cardTitle}>{l.name}</h3>
          <span className={s.muted}>Recorded {dayText(done.on)}</span>
        </div>
        <p className={s.body}>Survey: {done.yes ? "agreed" : "declined"}.
          {" "}Alumni list: {al === undefined || al.consent === null
            ? "declined or not asked" : "agreed"}.</p>
        {link !== undefined && !link.used && (
          <p className={s.muted}>Survey link due {dayText(link.dueOn)}.
            {" "}<a className={s.link}
              href={ihref("answer", link.token)}>Open the leaver's page
              (demo)</a></p>)}
        {link !== undefined && link.used && <p className={s.muted}>
          Answered. The answer carries no name.</p>}
      </div>);
  }
  return (
    <form className={s.card} onSubmit={(e) => {
      e.preventDefault();
      i.do({ type: "survey-consent", employeeId: l.id, yes: survey,
        on: i.today, lastDay: l.lastDay, days: st.surveyDays,
        token: newToken() });
      if (alumni && person !== null) {
        const al: Alumnus = { id: `al-${l.id}`, name: l.name,
          lastJobKey: jobKeyOf(l.id), lastJobText: person.role.en,
          departmentId: person.departmentId, leftOn: l.lastDay,
          consent: { on: i.today, wording: st.alumniConsentLine ||
            ALUMNI_CONSENT, withdrawnOn: null } };
        i.do({ type: "alumni-consent", alumnus: al });
      }
      i.audit("people.exit-consent-recorded", "Exit consent",
        `HR recorded the exit consents of ${l.name}.`);
    }}>
      <h3 className={s.cardTitle}>{l.name}</h3>
      <label className={s.check}>
        <input type="checkbox" checked={survey}
          onChange={(e) => setSurvey(e.target.checked)} />
        <span>{st.surveyWording}</span></label>
      <label className={s.check}>
        <input type="checkbox" checked={alumni} disabled={
          !st.flags.alumni}
          onChange={(e) => setAlumni(e.target.checked)} />
        <span>{st.alumniConsentLine}{st.flags.alumni ? "" :
          " (the alumni list is off)"}</span></label>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          Record the leaver's answers</button>
        <span className={s.muted}>Leave both unticked to record a no.</span>
      </div>
    </form>
  );
}

/**
 * `#/intel/answer/<token>`: the leaver's page, outside the app. One
 * question, a way to stop. The link is used once; the answer keeps the
 * group and the reason and nothing that names the person.
 */
export function AnswerPage(p: { token: string }) {
  const i = useIntel();
  const link = i.is.surveyLinks.find((l) => l.token === p.token);
  const [value, setValue] = useState("");
  const [done, setDone] = useState(false);
  const frame = (children: ReactNode) => (
    <OutsideFrame company={i.d.companyName.en}
      sub="A short survey for people who have left">{children}</OutsideFrame>);
  if (done) {
    return frame(<Notice strong title="Thank you">Your answer has been
      counted with others. It is not shown with your name.</Notice>);
  }
  if (link === undefined || link.used) {
    return frame(<Notice strong title="This link is used or not valid">
      There is nothing more to do here.</Notice>);
  }
  const dept = i.d.people.person(link.employeeId)?.departmentId ?? "";
  const group = SURVEY_GROUP_OF_DEPT[dept] ?? "Support functions";
  return frame(
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      if (value === "") return;
      i.do({ type: "survey-answer", token: p.token, group, value });
      setDone(true);
    }}>
      <fieldset className={s.card}>
        <legend className={s.cardTitle}>What was the main reason you left?
        </legend>
        {SURVEY_REASONS.map((r) => (
          <label key={r.id} className={s.check}>
            <input type="radio" name="reason" value={r.id}
              checked={value === r.id} onChange={() => setValue(r.id)} />
            <span>{r.label}</span></label>))}
      </fieldset>
      <p className={s.muted}>Your answer is counted with others. You can
        close this page at any time and nothing is sent.</p>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={value === ""}>Send my answer</button>
      </div>
    </form>);
}
