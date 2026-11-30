import { MIN_GROUP } from "../intel/people/data";
import { staffOf } from "./people";
import type { Audience, SurveyDef } from "./types";
import type { Engage } from "./useEngage";
import s from "./engage.module.css";

/** Who is asked, whether answers are anonymous and the smallest group. */
export function AudienceFields(p: { e: Engage; def: SurveyDef;
  onChange(patch: Partial<SurveyDef>): void }) {
  const { e, def } = p;
  const { say, d, nameOf } = e;
  const a = def.audience;
  const depts = d.people.departments();
  const bosses = [...new Set(staffOf(d).map((x) => x.approverId))]
    .filter((id) => staffOf(d).some((x) => x.id === id)).sort();
  const pick = (kind: Audience["kind"]): void => p.onChange({ audience:
    kind === "company" ? { kind } : kind === "department"
      ? { kind, departmentId: depts[0]?.id ?? "" }
      : { kind, managerId: bosses[0] ?? "" } });
  return (
    <>
      <div className={s.row}>
        <label className={s.field}><span>{say("bd.audience")}</span>
          <select className={s.input} value={a.kind} onChange={(x) =>
            pick(x.target.value as Audience["kind"])}>
            <option value="company">{say("aud.company")}</option>
            <option value="department">{say("aud.department")}</option>
            <option value="team">{say("aud.team")}</option>
          </select></label>
        {a.kind === "department" && (
          <label className={s.field}><span>{say("aud.which")}</span>
            <select className={s.input} value={a.departmentId}
              onChange={(x) => p.onChange({ audience: { kind: "department",
                departmentId: x.target.value } })}>
              {depts.map((x) => <option key={x.id} value={x.id}>
                {x.name[e.lang]}</option>)}
            </select></label>)}
        {a.kind === "team" && (
          <label className={s.field}><span>{say("aud.whose")}</span>
            <select className={s.input} value={a.managerId}
              onChange={(x) => p.onChange({ audience: { kind: "team",
                managerId: x.target.value } })}>
              {bosses.map((id) => <option key={id} value={id}>
                {nameOf(id)}</option>)}
            </select></label>)}
      </div>
      <label className={s.check}>
        <input type="checkbox" checked={def.anonymous} onChange={(x) =>
          p.onChange({ anonymous: x.target.checked })} />
        <span>{say("bd.anon")}</span>
      </label>
      <label className={s.field}><span>{say("bd.min", { n: MIN_GROUP })}</span>
        <input className={s.input} type="number" min={MIN_GROUP}
          value={def.minGroup} onChange={(x) => p.onChange({
            minGroup: Number(x.target.value) })} /></label>
      <p className={s.meta}>{say("bd.minNote", { n: MIN_GROUP })}</p>
    </>
  );
}
