import { DownloadPdf } from "../../pdf";
import { Button } from "../../ui/Button";
import { StatusChip } from "../../ui/kit";
import { Empty, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { Outside } from "../../shell/Outside";
import { locked, planOf, stageOf, undoRefusal, type Plan, type Signer }
  from "./model";
import { ActionsSection, ChecksSection, GoalsSection, SkillsSection }
  from "./Sections";
import { planDoc } from "./pdf";
import { href, Section } from "./parts";
import { useDev, type DevApi } from "./use";
import s from "./devplan.module.css";

/**
 * `#/talent-devplan/person/<id>`: one plan. Who may open it is checked
 * here (HR, the General manager, the line manager, the employee); IT,
 * read-only seats and anyone else get the "not for you" page.
 */
export function PlanPage(p: { id: string }) {
  const o = useDev();
  const { say } = o;
  if (!o.seatOk || !o.seeHere(p.id)) return <Outside />;
  const plan = planOf(o.view, p.id);
  const name = o.data.people.person(p.id) === null ? p.id : o.name(p.id);
  if (plan === undefined) {
    return (
      <div className={`${t.page} ${s.page}`}>
        <PageHead title={say("planOf", { name })}
          back={{ label: say("back"), href: href("list") }} />
        <Empty compact title={say("noPlanFor")} action={o.editHere(p.id)
          ? <OpenButton o={o} personId={p.id} /> : undefined} />
      </div>);
  }
  const edit = o.editHere(p.id);
  const lock = locked(plan);
  return (
    <div className={`${t.page} ${s.page}`}>
      <PageHead title={say("planOf", { name })}
        state={{ word: o.stageWord(stageOf(plan)) }}
        lede={o.roleOf(p.id)}
        back={{ label: say("back"), href: href("list") }}
        actions={<DownloadPdf filename={`development-plan-${p.id}`}
          label={say("pdf")} doc={() => planDoc(o, plan)} />} />
      <Agreement o={o} plan={plan} />
      <GoalsSection o={o} plan={plan} edit={edit} />
      <SkillsSection o={o} plan={plan} edit={edit} />
      <ActionsSection o={o} plan={plan} edit={edit} />
      <ChecksSection o={o} plan={plan} edit={edit} locked={lock} />
      <Steps o={o} personId={p.id} />
    </div>
  );
}

function OpenButton(p: { o: DevApi; personId: string }) {
  const { o } = p;
  return <Button variant="primary" onClick={() => {
    o.act({ kind: "open", personId: p.personId }, o.say("opened"));
  }}>{o.say("open")}</Button>;
}

/** Both sign-offs: the line manager's and the employee's. */
function Agreement(p: { o: DevApi; plan: Plan }) {
  const { o, plan } = p;
  const { say } = o;
  const sides: [Signer, string, Plan["manager"]][] = [
    ["manager", say("signManager"), plan.manager],
    ["employee", say("signEmployee"), plan.employee]];
  return (
    <Section title={say("agreement")} id="dp-agree">
      <ul className={s.list}>
        {sides.map(([who, label, sign]) => (
          <li key={who} className={s.item}>
            <span className={s.head}>{label}</span>
            {sign === null ? (
              <StatusChip tone="attention">{say("notSigned")}</StatusChip>
            ) : (
              <StatusChip tone="positive">{say("signedBy", {
                name: o.name(sign.by), date: o.day(sign.on) })}</StatusChip>
            )}
            {sign === null && o.signHere(plan.personId, who) ? (
              <Button variant="primary" onClick={() => {
                o.act({ kind: "sign", personId: plan.personId, who },
                  say("signed"));
              }}>{say("signOff")}</Button>) : null}
          </li>))}
      </ul>
      {locked(plan) ? <p className={s.muted}>{say("lockedNote")}</p> : null}
    </Section>
  );
}

/** The latest steps on this plan, with an undo where it may be taken. */
function Steps(p: { o: DevApi; personId: string }) {
  const { o, personId } = p;
  const { say } = o;
  const rows = o.state.devEvents.filter((e) => e.p.personId === personId)
    .slice(0, 8);
  const what = (k: string): string => say(`s_${k.replace(/-/g, "_")}` as
    "s_open");
  return (
    <Section title={say("steps")} id="dp-steps">
      {rows.length === 0 ? <p className={s.muted}>{say("noSteps")}</p> : (
        <ul className={s.list}>
          {rows.map((e) => {
            const can = !e.undone && undoRefusal(o.view, o.state.devEvents,
              e.id, o.whoFor(personId)) === null;
            return (
              <li key={e.id} className={s.row}>
                <span>{say("stepBy", { what: what(e.p.kind),
                  name: o.name(e.stamp.by), date: o.day(e.stamp.on) })}
                {e.undone ? ` (${say("undone")})` : ""}</span>
                {can ? <Button variant="quiet" onClick={() => o.undo(e.id)}>
                  {say("undo")}</Button> : null}
              </li>);
          })}
        </ul>)}
    </Section>
  );
}
