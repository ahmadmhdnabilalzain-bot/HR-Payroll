import { useState } from "react";
import { Button } from "../../ui/Button";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { roleRows, type Risk } from "./model";
import { BenchDrawer, BenchPill, Field, href, riskOptions, Steps }
  from "./parts";
import { useSucc } from "./use";
import s from "./succession.module.css";

/**
 * `#/talent-succession/map`: the critical roles, each with the people
 * in it, how many successors are named and the bench strength (with
 * the working in a drawer); mark a role as critical; look up a person.
 */
export function SuccessionMap() {
  const o = useSucc();
  const { say, view, data, edit } = o;
  const rows = roleRows(view);
  const marked = new Set(view.roles.map((r) => r.jobKey));
  const free = data.grades.roles().filter((r) => !marked.has(r.jobKey) &&
    o.holders(r.jobKey).length > 0);
  const [job, setJob] = useState("");
  const [risk, setRisk] = useState<Risk>("medium");
  const [why, setWhy] = useState("");
  const [who, setWho] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const pick = job === "" ? free[0]?.jobKey ?? "" : job;
  const shown = rows.find((r) => r.role.jobKey === open);
  return (
    <div className={`${t.page} ${s.page}`}>
      <PageHead title={say("title")} lede={say("lede")} />
      <section className={s.section} aria-labelledby="sx-roles">
        <h2 id="sx-roles" className={s.h2}>{say("roles")}</h2>
        {rows.length === 0 ? <p className={s.muted}>{say("noRoles")}</p> : (
          <ul className={s.list}>
            {rows.map(({ role, strength }) => (
              <li key={role.jobKey} className={s.row}>
                <span className={s.text}>
                  <a className={`${s.link} ${s.head}`}
                    href={href("role", role.jobKey)}>
                    {o.title(role.jobKey)}</a>
                  <span className={s.muted}>{o.dept(role.jobKey)}, {
                    say("risk")}: {say(`k_${role.risk}`)}</span>
                  <span className={s.muted}>{say("successors")}: {
                    view.successors.filter((x) =>
                      x.jobKey === role.jobKey).length}</span>
                </span>
                <span className={s.actions}>
                  <BenchPill level={strength.level} />
                  <Button variant="quiet"
                    onClick={() => setOpen(role.jobKey)}>
                    {say("why")}</Button>
                </span>
              </li>))}
          </ul>)}
      </section>
      {edit && (
        <section className={s.form} aria-labelledby="sx-mark">
          <h2 id="sx-mark" className={s.h2}>{say("markTitle")}</h2>
          {free.length === 0 ? <p className={s.muted}>{say("allMarked")}</p>
            : (<>
              <Field label={say("pickRole")} value={pick} onChange={setJob}
                options={free.map((r) => [r.jobKey,
                  o.title(r.jobKey)] as [string, string])} />
              <Field label={say("risk")} value={risk}
                onChange={(v) => setRisk(v as Risk)}
                options={riskOptions(say)} />
              <Field label={say("reason")} value={why} onChange={setWhy} />
              <Button variant="primary" onClick={() => {
                if (why.trim() === "") return o.tell(say("needReason"));
                if (o.act({ kind: "mark", jobKey: pick,
                  reason: why.trim(), risk }, say("marked"))) {
                  setWhy(""); setJob("");
                }
              }}>{say("mark")}</Button>
            </>)}
        </section>)}
      <section className={s.form} aria-labelledby="sx-look">
        <h2 id="sx-look" className={s.h2}>{say("lookup")}</h2>
        <div className={s.inline}>
          <Field label={say("person")} value={who} onChange={setWho}
            options={[["", say("pickPerson")], ...o.people.map((p) =>
              [p.id, o.name(p.id)] as [string, string])]} />
          {who !== "" && <a className={s.link}
            href={href("person", who)}>{say("go")}</a>}
        </div>
      </section>
      <Steps o={o} />
      <BenchDrawer open={open !== null} onClose={() => setOpen(null)}
        counts={shown?.strength.counts}
        roleTitle={open === null ? undefined : o.title(open)} />
    </div>
  );
}
