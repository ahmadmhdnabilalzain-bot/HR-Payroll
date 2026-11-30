import { useState } from "react";
import { SAMPLE_CVS, skillsFor } from "../../demo/data/recruiting-cv";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { PageHead } from "../../ui/templates";
import { readCv } from "../cv/read";
import { CV_RULES, type CvRead, type CvRule } from "../cv/types";
import { hubHref } from "../nav";
import { Scroll } from "../Scroll";
import s from "../recruiting.module.css";
import { CvSave } from "./CvSave";
import { rankReqs } from "../rank/view";
import { useSay, type AtsKey, type Say } from "./words";

/**
 * Read a CV (`#/people/recruiting/cv`): paste a CV or pick a sample;
 * the fixed rules read it and each rule is written beside its result.
 * HR and the General Manager then check the fields and save them as a
 * candidate on a requisition (a log entry and a trail line).
 */
export function CvReader() {
  const { data, state } = useDemo();
  const say = useSay();
  const reqs = rankReqs(data, state).filter((r) => r.status === "open");
  const [reqKey, setReqKey] = useState(reqs[0]?.key ?? "");
  const [cv, setCv] = useState("");
  const req = reqs.find((r) => r.key === reqKey) ?? null;
  const skills = skillsFor(req?.jobKey ?? "");
  const read = cv.trim() === "" ? null : readCv(cv, skills);
  return (
    <section className={s.page} aria-labelledby="cv-h">
      <PageHead id="cv-h" title={say("cv.title")} lede={say("cv.lede")}
        back={{ label: say("back"), href: hubHref() }} />
      <div className={s.group}>
        <label className={s.field}>{say("cv.position")}
          <select value={reqKey} onChange={(e) => setReqKey(e.target.value)}>
            {reqs.map((r) => <option key={r.key} value={r.key}>
              {r.title}, {r.departmentText}</option>)}
          </select></label>
        <h2 className={s.h3}>{say("cv.samples")}</h2>
        <div className={s.row}>
          {SAMPLE_CVS.map((x) => (
            <button key={x.id} type="button"
              className={`${b.btn} ${b.secondary}`}
              onClick={() => setCv(x.text)}>{say("cv.use", { label:
                say(`sample.${x.id}` as AtsKey) })}</button>
          ))}
        </div>
        <label className={s.field}>{say("cv.text")}
          <textarea value={cv} rows={8} dir="auto"
            onChange={(e) => setCv(e.target.value)} /></label>
      </div>
      {read === null ? <p className={s.quiet}>{say("cv.empty")}</p> : (
        <Result read={read} say={say} skills={skills} />
      )}
      {read !== null && req !== null && (
        <CvSave key={`${reqKey}:${cv}`} read={read} req={req}
          skills={skills} />
      )}
    </section>
  );
}

function valueOf(read: CvRead, r: CvRule, say: Say, m: number): string {
  switch (r) {
    case "years": return read.years.evidence === null ? say("cv.notFound")
      : say("years.n", { n: read.years.value });
    case "skills": return read.skills.value.length === 0
      ? say("skills.none", { m }) : say("skills.n", { n:
        read.skills.value.length, m, list: read.skills.value.join(", ") });
    case "education": return say(`edu.${read.education.value}`);
    default: return read[r].value === "" ? say("cv.notFound")
      : read[r].value;
  }
}

function Result(p: { read: CvRead; say: Say; skills: readonly string[] }) {
  const { read, say } = p;
  return (
    <div className={s.group}>
      <h2 className={s.h3}>{say("cv.result")}</h2>
      <Scroll label={say("cv.result")}>
        <table className={s.table}>
          <thead><tr><th scope="col">{say("cv.colField")}</th>
            <th scope="col">{say("cv.colValue")}</th>
            <th scope="col">{say("cv.colRule")}</th>
            <th scope="col">{say("cv.colSeen")}</th></tr></thead>
          <tbody>
            {CV_RULES.map((r) => (
              <tr key={r} data-rule={r}>
                <th scope="row">{say(`field.${r}`)}</th>
                <td dir="auto">{valueOf(read, r, say, p.skills.length)}</td>
                <td>{say(`rule.${r}`, { skills: p.skills.join(", ") })}</td>
                <td dir="auto">{read[r].evidence ?? say("cv.notFound")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Scroll>
      <p className={s.quiet}>{say("cv.honest")}</p>
    </div>
  );
}
