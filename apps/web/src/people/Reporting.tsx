import { useLocale } from "../i18n/LocaleProvider";
import { useState } from "react";
import { trailArrow } from "../i18n/arrow";
import type { Person } from "../demo/data/people-types";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { canSee, personFor, requestRows } from "../demo/time-off";
import { RequestList } from "../home/RequestList";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { GradeChip, personHref } from "../ui/GradeChip";
import { Card, SectionHeader } from "../ui/kit";
import { G } from "./team/org-words";
import { RoleSheet } from "./team/RoleSheet";
import { fill } from "./team/words";
import p from "./page.module.css";
import s from "./team/grades.module.css";

/** A person as a link (profile when the viewer may open it, else the
 * org chart at them), with their grade beside the name. */
function Who(q: { id: string; name: string; title?: string }) {
  const { data, state } = useDemo();
  return (
    <span className={s.person}>
      <Avatar id={q.id} name={q.name} size="sm" />
      <a href={personHref(canSee(data, state, q.id), q.id)}>{q.name}</a>
      <GradeChip id={q.id} />
      {q.title !== undefined && <span className={s.muted}>{q.title}</span>}
    </span>
  );
}

/**
 * The profile's reporting block: grade and level, the line manager
 * (and a dotted line), the direct reports, and the role description
 * as a sheet. Everyone who can open the profile sees it; no pay.
 */
export function Reporting(q: { person: Person }) {
  const { data } = useDemo();
  const [open, setOpen] = useState(false);
  const x = q.person;
  const g = data.grades.of(x.id);
  const r = data.grades.reportsTo(x.id);
  const role = data.grades.roleOf(x.id);
  if (g === null || r === null) return null;
  const w = G.reporting;
  const line = data.team.reportingLine(x.id);
  return (
    <div data-reporting="">
      <Card as="section" labelledBy="rep-title" pad="md" container>
        <SectionHeader id="rep-title" title={w.title} />
        <div className={p.section}>
          <div className={s.row}>
            <span className={s.label}>{G.org.grade}</span>
            <span className={s.person}>
              <span className={s.big} data-grade-code="">{g.code}</span>
              <span>{g.levelName}</span>
            </span>
            {role !== null && (
              <span className={s.muted}>{role.starting.text}</span>)}
          </div>
          <div className={s.row}>
            <span className={s.label}>{w.reportsTo}</span>
            {r.manager === null ? <span>{w.board}</span> : (
              <Who id={r.manager.employeeId} name={r.manager.name}
                title={r.manager.title} />)}
          </div>
          {r.dotted !== null && (
            <div className={s.row} data-dotted="">
              <span className={s.label}>{w.dotted}</span>
              <Who id={r.dotted.employeeId} name={r.dotted.name}
                title={fill(w.dottedFor, { for: r.dotted.for })} />
            </div>
          )}
          {line.length > 1 && (
            <p className={s.muted}>{`${w.path}: ` +
              line.map((m) => m.name).join(` ${trailArrow()} `)}</p>
          )}
          <div>
            <h3 className={s.h3}>{w.direct}</h3>
            {r.directReportIds.length === 0 ? (
              <p className={s.muted}>
                {fill(w.noDirect, { name: x.name.en })}</p>
            ) : (
              <ul className={s.people} aria-label={w.direct}>
                {r.directReportIds.map((id) => {
                  const d = data.people.person(id);
                  return d === null ? null : (
                    <li key={id}>
                      <Who id={id} name={d.name.en} title={d.role.en} />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <p className={s.links}>
            {role !== null && (
              <Button variant="quiet" size="s"
                onClick={() => setOpen(true)}>{G.role.open}</Button>)}
            <a href={hrefOf("people", "team", "org", x.id)}>{w.inChart}</a>
            <a href={hrefOf("people", "team", "grades")}>{G.role.grades}</a>
            <a href={hrefOf("me", "policies")}>{G.role.guidelines}</a>
          </p>
        </div>
        <RoleSheet jobKey={open ? role?.jobKey ?? null : null}
          personId={x.id} onClose={() => setOpen(false)} />
      </Card>
    </div>
  );
}

/**
 * The person's KPIs this year, each with its state in words (on
 * track, at risk, behind) and the overall state, worst first. The
 * person themselves get a link to My KPIs.
 */
export function Kpis(q: { person: Person }) {
  const { data, state } = useDemo();
  const k = data.grades.kpis(q.person.id);
  const me = personFor(data, state.role) === q.person.id;
  const w = G.kpi;
  const head = k.state === "none" ? undefined : (
    <span className={s.state} data-state={k.state}>{k.stateText}</span>
  );
  return (
    <div data-kpis={k.state}>
      <Card as="section" labelledBy="kpi-title" pad="md" container>
        <SectionHeader id="kpi-title" title={w.title} sub={head} />
        <div className={p.section}>
          {k.goals.length === 0 ? <p className={s.muted}>{w.none}</p> : (
            <>
              <p className={s.muted}>{k.summary}</p>
              <ul className={s.kpis}>
                {k.goals.map((g) => (
                  <li key={g.id}>
                    <span className={s.kpiTitle}>{g.title}</span>
                    <span className={s.state} data-state={g.state}>
                      {g.stateText}</span>
                    <span className={s.kpiText}>
                      {`${g.progressText}. Due ${g.dueOn.display}`}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {me && <a className={s.linkBtn} href={hrefOf("me", "kpis")}>
            {w.all}</a>}
        </div>
      </Card>
    </div>
  );
}

/** The Requests view of the profile: the person's leave requests as
 * the viewer may see them, with the usual decide and withdraw. */
export function PersonRequests(q: { person: Person }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const rows = requestRows(data, state).filter((r) =>
    r.employeeId === q.person.id);
  return (
    <RequestList title={t("swPeopleRest.reportingLeaveRequests")} rows={rows}
      empty={t("swPeopleRest.reportingNoLeaveRequests",
        { name: q.person.name.en })} />
  );
}
