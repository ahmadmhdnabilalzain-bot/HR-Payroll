import { useState } from "react";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { benchByDept, impactOf, roleRows, type Risk } from "./model";
import { BenchDrawer, BenchPill, DeptBenchList, Field, href, riskOptions,
  Steps } from "./parts";
import { useSucc } from "./use";
import s from "./succession.module.css";

/**
 * `#/talent-succession/map`: the critical roles, each with its risk and
 * impact, the people in it, how many successors are named and the bench
 * strength (with the working in a drawer); the bench by department; mark
 * a role as critical; look up a person.
 */
export function SuccessionMap() {
  const o = useSucc();
  const { say, view, data, edit, ext } = o;
  const rows = roleRows(view);
  const depts = benchByDept(rows.map(({ role, strength }) => ({
    key: o.deptKey(role.jobKey), label: o.dept(role.jobKey),
    level: strength.level })));
  const marked = new Set(view.roles.map((r) => r.jobKey));
  const free = data.grades.roles().filter((r) => !marked.has(r.jobKey) &&
    o.holders(r.jobKey).length > 0);
  const [job, setJob] = useState("");
  const [risk, setRisk] = useState<Risk>("medium");
  const [why, setWhy] = useState("");
  const [impact, setImpact] = useState<Risk>("medium");
  const [impactWhy, setImpactWhy] = useState("");
  const [who, setWho] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [deptOpen, setDeptOpen] = useState(false);
  const pick = job === "" ? free[0]?.jobKey ?? "" : job;
  const shown = rows.find((r) => r.role.jobKey === open);
  return (
    <div className={`${t.page} ${s.page}`}>
      <PageHead title={say("title")} lede={say("lede")} />
      <Card as="section" labelledBy="sx-roles" container pad="md"
        className={s.section}>
        <SectionHeader id="sx-roles" title={say("roles")} />
        {rows.length === 0 ? <p className={s.muted}>{say("noRoles")}</p> : (
          <ul className={s.list}>
            {rows.map(({ role, strength }) => (
              <li key={role.jobKey} className={s.row}>
                <span className={s.text}>
                  <a className={`${s.link} ${s.head}`}
                    href={href("role", role.jobKey)}>
                    {o.title(role.jobKey)}</a>
                  <span className={s.muted}>{o.dept(role.jobKey)}, {
                    say("risk")}: {say(`k_${role.risk}`)}{ext && <>, {
                    say("impact")}: {say(`k_${impactOf(role)}`)}</>}</span>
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
      </Card>
      {ext && (
        <Card as="section" labelledBy="sx-dept" container pad="md"
          className={s.section}>
          <SectionHeader id="sx-dept" title={say("deptBench")} />
          <p className={s.muted}>{say("deptLede")}</p>
          {depts.length === 0 ? <p className={s.muted}>{say("noRoles")}</p>
            : <DeptBenchList rows={depts} />}
          <div className={s.actions}>
            <Button variant="quiet" onClick={() => setDeptOpen(true)}>
              {say("why")}</Button>
          </div>
        </Card>)}
      {edit && (
        <Card as="section" labelledBy="sx-mark" container pad="md"
          className={`${s.section} ${s.form}`}>
          <SectionHeader id="sx-mark" title={say("markTitle")} />
          {free.length === 0 ? <p className={s.muted}>{say("allMarked")}</p>
            : (<>
              <Field label={say("pickRole")} value={pick} onChange={setJob}
                options={free.map((r) => [r.jobKey,
                  o.title(r.jobKey)] as [string, string])} />
              <Field label={say("risk")} value={risk}
                onChange={(v) => setRisk(v as Risk)}
                options={riskOptions(say)} />
              <Field label={say("reason")} value={why} onChange={setWhy} />
              {ext && <>
                <Field label={say("impact")} value={impact}
                  onChange={(v) => setImpact(v as Risk)}
                  options={riskOptions(say)} />
                <Field label={say("impactWhy")} value={impactWhy}
                  onChange={setImpactWhy} />
              </>}
              <Button variant="primary" onClick={() => {
                if (why.trim() === "" || (ext && impactWhy.trim() === "")) {
                  return o.tell(say("needReason"));
                }
                if (o.act({ kind: "mark", jobKey: pick,
                  reason: why.trim(), risk,
                  impact: ext ? impact : "medium",
                  impactWhy: ext ? impactWhy.trim() : "" },
                say("marked"))) {
                  setWhy(""); setImpactWhy(""); setJob("");
                }
              }}>{say("mark")}</Button>
            </>)}
        </Card>)}
      <Card as="section" labelledBy="sx-look" container pad="md"
        className={`${s.section} ${s.form}`}>
        <SectionHeader id="sx-look" title={say("lookup")} />
        <div className={s.inline}>
          <Field label={say("person")} value={who} onChange={setWho}
            options={[["", say("pickPerson")], ...o.people.map((p) =>
              [p.id, o.name(p.id)] as [string, string])]} />
          {who !== "" && <a className={s.link}
            href={href("person", who)}>{say("go")}</a>}
        </div>
      </Card>
      <Steps o={o} />
      <BenchDrawer open={open !== null} onClose={() => setOpen(null)}
        counts={shown?.strength.counts}
        roleTitle={open === null ? undefined : o.title(open)} />
      {ext && <BenchDrawer open={deptOpen}
        onClose={() => setDeptOpen(false)} />}
    </div>
  );
}
