import { Button } from "../../ui/Button";
import { Avatar, StatusChip } from "../../ui/kit";
import { Empty, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { nextAction, planOf, stageOf, type Plan } from "./model";
import { href, PlanRow, Section, STAGE_KIT } from "./parts";
import { useDev, type DevApi } from "./use";
import s from "./devplan.module.css";

/**
 * `#/talent-devplan/list`: the plans the viewer may see (HR and the
 * General manager: all; a line manager: their reports; an employee:
 * their own, so the employee lands on the plan itself), and, for those
 * who may write, the people with no plan yet to open one for.
 */
export function DevList() {
  const o = useDev();
  const { say } = o;
  const plans = o.view.plans.filter((p) => o.seeHere(p.personId));
  const open = o.people.filter((p) => planOf(o.view, p.id) === undefined &&
    o.editHere(p.id));
  return (
    <div className={`${t.page} ${s.page}`}>
      <PageHead title={say("title")} lede={say("lede")} />
      <Section title={say("plans")} id="dp-plans">
        {plans.length === 0 ? <Empty compact title={say("noPlans")} /> : (
          <ul className={s.list}>
            {plans.map((p) => <PlanLine key={p.personId} o={o} plan={p} />)}
          </ul>)}
      </Section>
      {open.length === 0 ? null : (
        <Section title={say("openTitle")} id="dp-open">
          <p className={s.muted}>{say("openLede")}</p>
          <ul className={s.list}>
            {open.map((p) => (
              <li key={p.id} className={s.row}>
                <span className={s.person}>
                  <Avatar id={p.id} name={o.name(p.id)} size={32} />
                  <span className={s.head}>{o.name(p.id)}</span>
                </span>
                <span className={s.muted}>{o.roleOf(p.id)}</span>
                <Button variant="secondary" onClick={() => {
                  o.act({ kind: "open", personId: p.id }, say("opened"));
                }}>{say("open")}</Button>
              </li>))}
          </ul>
        </Section>)}
    </div>
  );
}

function PlanLine(p: { o: DevApi; plan: Plan }) {
  const { o, plan } = p;
  const next = nextAction(plan);
  const stage = stageOf(plan);
  return (
    <PlanRow to={href("person", plan.personId)}>
      <span className={s.person}>
        <Avatar id={plan.personId} name={o.name(plan.personId)} size={32} />
        <span className={s.text}>
          <span className={s.head}>{o.name(plan.personId)}</span>
          <span className={s.muted}>{o.roleOf(plan.personId)}</span>
          <span><StatusChip tone={STAGE_KIT[stage]}>
            {o.stageWord(stage)}</StatusChip></span>
          <span className={s.muted}>{next === null ? o.say("noDue")
            : o.say("nextDue", { title: next.title,
              date: o.day(next.due) })}
          </span>
        </span>
      </span>
    </PlanRow>
  );
}
