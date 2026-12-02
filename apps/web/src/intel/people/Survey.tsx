import { useState, type ReactNode } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import {
  ALUMNI_CONSENT,
  SURVEY_GROUP_OF_DEPT,
  SURVEY_REASONS,
  tallyAnswers,
  type Alumnus,
} from "./data";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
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
  const { t } = useLocale();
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
      <PageHead id="sv-h" title={t("swIntelPeople.surveyTitle")}
        state={{ word: t("swW2A.surveyStateAnswers", { count: all }) }}
        lede={t("swIntelPeople.surveyLede")}
        back={{ label: t("swIntelPeople.knowBackMoves"),
          href: "#/people/moves/leavers" }} />
      <Strip items={[[t("swIntelPeople.surveyStatSoFar"), all],
        [t("swIntelPeople.surveyStatConsents"),
          Object.values(i.is.surveyConsent).filter((c) => c.yes).length],
        [t("swIntelPeople.surveyStatWaiting"),
          i.is.surveyLinks.filter((l) => !l.used).length]]}
      />
      <Card as="section" labelledBy="sv-why" informational>
        <SectionHeader level={2} id="sv-why"
          title={t("swIntelPeople.surveyWhyHead")} />
        {all < min ? <p className={s.muted}>
          {t("swIntelPeople.pulseFewer", { min })}</p>
          : overall.map(({ r, n }) => (
            <Bar key={r.id} label={r.label} value={n} of={all}
              text={t("swIntelPeople.surveyNOfAll", { n, all })} />))}
      </Card>
      <Card as="section" labelledBy="sv-group" informational>
        <SectionHeader level={2} id="sv-group"
          title={t("swIntelPeople.surveyByGroup")} />
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {t("swIntelPeople.surveyGroupCaption")}</caption>
            <thead><tr>
              <th scope="col">{t("swIntelPeople.surveyColGroup")}</th>
              <th scope="col">{t("swIntelPeople.surveyStatAnswers")}</th>
              <th scope="col">{t("swIntelPeople.surveyColReason")}</th>
            </tr></thead>
            <tbody>
              {groups.map((g) => {
                const top = g.counts === null ? undefined : Object.entries(
                  g.counts).sort((x, y) => y[1] - x[1])[0];
                return (
                  <tr key={g.group}>
                    <td>{g.group}</td>
                    <td>{g.hidden ? t("swIntelPeople.esgNotShown") : g.n}</td>
                    <td>{g.hidden ? (g.why === "small"
                      ? t("swIntelPeople.surveyFewerShort", { min })
                      : t("swIntelPeople.surveyHeldBack"))
                      : top === undefined ? "" : reasonWord(top[0])}</td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Card as="section" labelledBy="sv-consent" container>
        <SectionHeader level={2} id="sv-consent"
          title={t("swIntelPeople.surveyConsentHead")} />
        <p className={s.muted}>{t("swIntelPeople.surveyConsentLede")}</p>
        {leavers.length === 0 ? <p className={s.muted}>
          {t("swIntelPeople.surveyNobody")}</p> : leavers.map((l) => (
          <Consent key={l.employeeId} i={i}
          l={{ id: l.employeeId, name: l.personName,
            lastDay: l.lastWorkingDay.iso }} />))}
      </Card>
    </section>
  );
}

function Consent(p: { i: Intel;
  l: { id: string; name: string; lastDay: string } }) {
  const { i, l } = p;
  const { t } = useLocale();
  const done = i.is.surveyConsent[l.id];
  const link = i.is.surveyLinks.find((x) => x.employeeId === l.id);
  const [survey, setSurvey] = useState(false);
  const [alumni, setAlumni] = useState(false);
  const person = i.d.people.person(l.id);
  const st = i.is.settings;
  if (done !== undefined) {
    const al = i.is.alumni.find((a) => a.id === `al-${l.id}`);
    return (
      <Card as="section" variant="flat" labelledBy={`sv-c-${l.id}`}
        container>
        <div className={s.cardHead}>
          <SectionHeader level={3} id={`sv-c-${l.id}`} title={l.name} />
          <span className={s.muted}>{t("swIntelPeople.surveyRecorded",
            { date: dayText(done.on) })}</span>
        </div>
        <p className={s.body}>{t("swIntelPeople.surveyConsentLine", {
          survey: done.yes ? t("swIntelPeople.surveyAgreed")
            : t("swIntelPeople.surveyDeclined"),
          alumni: al === undefined || al.consent === null
            ? t("swIntelPeople.surveyDeclinedOrNot")
            : t("swIntelPeople.surveyAgreed") })}</p>
        {link !== undefined && !link.used && (
          <p className={s.muted}>{t("swIntelPeople.surveyLinkDue",
            { date: dayText(link.dueOn) })}
            {" "}<a className={s.link}
              href={ihref("answer", link.token)}>
              {t("swIntelPeople.surveyOpenPage")}</a></p>)}
        {link !== undefined && link.used && <p className={s.muted}>
          {t("swIntelPeople.surveyAnswered")}</p>}
      </Card>);
  }
  return (
    <Card as="section" variant="flat" labelledBy={`sv-c-${l.id}`}
      container>
      <form onSubmit={(e) => {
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
        <SectionHeader level={3} id={`sv-c-${l.id}`} title={l.name} />
        <label className={s.check}>
          <input type="checkbox" checked={survey}
            onChange={(e) => setSurvey(e.target.checked)} />
          <span>{st.surveyWording}</span></label>
        <label className={s.check}>
          <input type="checkbox" checked={alumni} disabled={
            !st.flags.alumni}
            onChange={(e) => setAlumni(e.target.checked)} />
          <span>{st.alumniConsentLine}{st.flags.alumni ? "" :
            ` ${t("swIntelPeople.surveyAlumniOff")}`}</span></label>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.secondary}`}>
            {t("swIntelPeople.surveyRecordAnswers")}</button>
          <span className={s.muted}>{t("swIntelPeople.surveyUntickedNo")}
          </span>
        </div>
      </form>
    </Card>
  );
}

/**
 * `#/intel/answer/<token>`: the leaver's page, outside the app. One
 * question, a way to stop. The link is used once; the answer keeps the
 * group and the reason and nothing that names the person.
 */
export function AnswerPage(p: { token: string }) {
  const i = useIntel();
  const { t } = useLocale();
  const link = i.is.surveyLinks.find((l) => l.token === p.token);
  const [value, setValue] = useState("");
  const [done, setDone] = useState(false);
  const frame = (children: ReactNode) => (
    <OutsideFrame company={i.d.companyName.en}
      sub={t("swIntelPeople.surveyShortSub")}>{children}</OutsideFrame>);
  if (done) {
    return frame(<Notice strong title={t("swIntelPeople.surveyThanksTitle")}>
      {t("swIntelPeople.surveyThanksBody")}</Notice>);
  }
  if (link === undefined || link.used) {
    return frame(<Notice strong title={t("swIntelPeople.surveyUsedTitle")}>
      {t("swIntelPeople.surveyUsedBody")}</Notice>);
  }
  const dept = i.d.people.person(link.employeeId)?.departmentId ?? "";
  // i18n-ok: group key of the data
  const group = SURVEY_GROUP_OF_DEPT[dept] ?? "Support functions";
  return frame(
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      if (value === "") return;
      i.do({ type: "survey-answer", token: p.token, group, value });
      setDone(true);
    }}>
      <Card as="section" labelledBy="sv-reason" container>
        <fieldset className={s.group}>
          <legend className={s.cardTitle} id="sv-reason">
            {t("swIntelPeople.surveyMainReason")}</legend>
          {SURVEY_REASONS.map((r) => (
            <label key={r.id} className={s.check}>
              <input type="radio" name="reason" value={r.id}
                checked={value === r.id} onChange={() => setValue(r.id)} />
              <span>{r.label}</span></label>))}
        </fieldset>
      </Card>
      <p className={s.muted}>{t("swIntelPeople.surveyAnswerNote")}</p>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={value === ""}>
          {t("swIntelPeople.surveySendAnswer")}</button>
      </div>
    </form>);
}
