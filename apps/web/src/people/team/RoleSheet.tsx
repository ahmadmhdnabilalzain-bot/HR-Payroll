import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { canSee } from "../../demo/time-off";
import { GradeChip, ReportsToLine } from "../../ui/GradeChip";
import { Avatar, SectionHeader } from "../../ui/kit";
import { Sheet } from "../../ui/templates";
import { G } from "./org-words";
import s from "./grades.module.css";

/**
 * A role description as a side sheet, from any org chart box or
 * profile: purpose, what the role does, the KPIs it is measured on,
 * its grade range and starting grade, who it reports to and who holds
 * it. For one person, their own grade and line come first. No pay.
 */
export function RoleSheet(p: { jobKey: string | null;
  personId?: string | null; onClose(): void }) {
  const { data, state } = useDemo();
  const r = p.jobKey === null ? null : data.grades.role(p.jobKey);
  const w = G.role;
  const who = p.personId == null ? null : data.people.person(p.personId);
  return (
    <Sheet open={r !== null} title={r?.title ?? ""} onClose={p.onClose}>
      {r !== null && (
        <div className={s.sheet} data-role={r.jobKey}>
          {who !== null && (
            <div className={s.sheetWho}>
              <Avatar id={who.id} name={who.name.en} size="md" />
              <div>
                <p className={s.sheetName}>
                  {canSee(data, state, who.id)
                    ? <a href={hrefOf("people", who.id)}>{who.name.en}</a>
                    : who.name.en}
                  <GradeChip id={who.id} />
                </p>
                <ReportsToLine id={who.id} />
              </div>
            </div>
          )}
          <section aria-labelledby="role-purpose">
            <SectionHeader level={3} id="role-purpose" title={w.purpose} />
            <p className={s.body}>{r.purpose}</p>
          </section>
          <section aria-labelledby="role-does">
            <SectionHeader level={3} id="role-does" title={w.does} />
            <ul className={s.bullets}>
              {r.responsibilities.map((x) => <li key={x}>{x}</li>)}
            </ul>
          </section>
          <section aria-labelledby="role-kpis">
            <SectionHeader level={3} id="role-kpis" title={w.kpis} />
            <ul className={s.bullets}>
              {r.kpis.map((x) => <li key={x}>{x}</li>)}
            </ul>
          </section>
          <dl className={s.facts}>
            <div><dt>{w.starts}</dt><dd>{r.starting.text}</dd></div>
            <div><dt>{w.grade}</dt><dd>{r.gradeRange}</dd></div>
            <div><dt>{w.reportsTo}</dt><dd>{r.reportsToText}</dd></div>
            <div><dt>{w.dept}</dt><dd>{r.departmentText}</dd></div>
            <div>
              <dt>{w.heldBy}</dt>
              <dd>
                <ul className={s.holders}>
                  {r.holderIds.map((id) => {
                    const h = data.people.person(id);
                    if (h === null) return null;
                    return (
                      <li key={id}>
                        <a href={canSee(data, state, id)
                          ? hrefOf("people", id)
                          : hrefOf("people", "team", "org", id)}>
                          {h.name.en}</a>
                        <GradeChip id={id} />
                      </li>
                    );
                  })}
                </ul>
              </dd>
            </div>
          </dl>
          <p className={s.links}>
            <a href={hrefOf("people", "team", "grades")}>{w.grades}</a>
            <a href={hrefOf("me", "policies")}>{w.guidelines}</a>
          </p>
        </div>
      )}
    </Sheet>
  );
}
