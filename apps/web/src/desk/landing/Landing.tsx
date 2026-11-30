import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { RowChevron, RowLink } from "../../ui/RowLink";
import { useDesk } from "../ctx";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
import { itemHref } from "../../item/href";
import { deskItemId } from "../define";
import { planDoc } from "./doc";
import { hiresOf, IDEA, mayAct, planOf, progressWord, STATE_WORD,
  visibleHires, type Plan } from "./model";

/**
 * `#/desk/landing`: the first weeks of every new starter, one plain
 * track per person, from the company's own checklist. A line manager
 * sees their own team, a new joiner only their own plan, HR everyone;
 * IT sees none. A step is ticked by a person, or booked as a task for
 * the owner; nothing here files anything with an authority.
 */
export function Landing(p: { rest: string[] }) {
  const c = useDesk();
  const { state } = useDemo();
  const hires = visibleHires(c, hiresOf(c));
  const [key] = p.rest;
  const plans = hires.map((h) => planOf(c, state, h));
  const one = key === undefined ? undefined
    : plans.find((x) => x.hire.key === key);
  if (key !== undefined && one === undefined) {
    return (
      <Page id="landing-na" title="First weeks"
        lede="That plan is not here, or it is not yours to open."
        back={{ label: "First weeks", href: hrefOf("desk", "landing") }}>
        <p><a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("desk", "landing")}>Back to the list</a></p>
      </Page>);
  }
  if (one !== undefined) return <PlanPage plan={one} />;
  return (
    <Page id="landing" title="First weeks"
      state={plans.some((x) => x.overdue > 0)
        ? { word: `${String(plans.reduce((n, x) => n + x.overdue, 0))} late`,
          tone: "warning" }
        : { word: plans.length === 0 ? "No new starters" : "On track" }}
      lede="Each new starter's first weeks as one plain list: who does
        what, and by when. Dates count from the start date.">
      <Strip items={[["New starters", plans.length],
        ["Steps late", plans.reduce((n, x) => n + x.overdue, 0)],
        ["Due this week", plans.reduce((n, x) => n + x.soon, 0)]]} />
      {plans.length === 0 ? (
        <p className={s.muted}>{c.viewer.role === "employee"
          ? "You are past your first weeks, so there is nothing for you " +
            "here."
          : "Nobody new in the last two months, and no offer waiting " +
            "to start."}</p>
      ) : (
        <ul className={s.list} aria-label="New starters">
          {plans.map((x) => <Row key={x.hire.key} plan={x}
            today={c.asOf} />)}
        </ul>)}
      <Basis>Read from: the staff list (start dates), accepted offers
        waiting to start, and the company's checklist. Nothing is sent
        to anyone until a person books a step.</Basis>
    </Page>
  );
}

function Row(p: { plan: Plan; today: string }) {
  const h = p.plan.hire;
  const next = p.plan.next;
  return (
    <li>
      <RowLink href={hrefOf("desk", "landing", h.key)} className={s.card}>
        <span className={s.cardHead}>
          <span className={s.cardTitle}>{h.name}</span>
          <Pill strong={p.plan.overdue > 0}>
            {h.personId === null ? "Not started" : "Started"}
          </Pill>
        </span>
        <span className={s.meta}>{h.role}, starts {formatDate(h.startOn,
          "en")}. {progressWord(p.plan)}.</span>
        {next !== null && (
          <span className={s.meta}>Next: {next.step.title}, due{" "}
            {formatDate(next.dueOn, "en")}.</span>)}
        <RowChevron />
      </RowLink>
    </li>
  );
}

function PlanPage(p: { plan: Plan }) {
  const c = useDesk();
  const act = useDo();
  const h = p.plan.hire;
  const mine = h.personId === c.viewer.me;
  const day = (iso: string): string => formatDate(iso, "en");
  return (
    <Page id="landing-plan" title={mine ? "Your first weeks"
      : `First weeks: ${h.name}`}
    state={p.plan.overdue > 0 ? { word: `${String(p.plan.overdue)} late`,
      tone: "warning" } : { word: "On track" }}
    lede={`${h.role}, starting ${day(h.startOn)}. ${progressWord(p.plan)}.`}
    back={{ label: "First weeks", href: hrefOf("desk", "landing") }}
    actions={<DownloadDoc filename={`first-weeks-${h.key}`}
      doc={() => planDoc(p.plan, c.asOf)} />}>
      <Strip items={[["Done", p.plan.done], ["Late", p.plan.overdue],
        ["Due this week", p.plan.soon]]} />
      <ol className={s.steps} aria-label="Steps">
        {p.plan.rows.map((r, i) => {
          const can = mayAct(c.viewer, h, r.step.owner);
          return (
            <li key={r.step.id} className={s.step}>
              <span className={`${s.stepMark} ${r.state === "done"
                ? s.stepDone : ""}`} aria-hidden="true">
                {r.state === "done" ? "✓" : String(i + 1)}</span>
              <div className={s.stepBody}>
                <p className={s.stepTitle}>{r.step.title}</p>
                <p className={s.meta}>{r.ownerWord}, due {day(r.dueOn)}.{" "}
                  {r.step.note}</p>
              </div>
              <div className={s.stepSide}>
                <Pill strong={r.state === "overdue"}>
                  {STATE_WORD[r.state]}</Pill>
                {r.state !== "done" && can && (
                  <div className={s.actions}>
                    <button type="button" className={`${b.btn} ${b.quiet}`}
                      onClick={() => act.log({ idea: IDEA, kind:
                        "step-done", ref: h.key, data: { stepId:
                          r.step.id } }, "Step marked done.")}>
                      Mark done</button>
                    {r.taskId === null && r.step.owner !== "hire" && (
                      <button type="button"
                        className={`${b.btn} ${b.secondary}`}
                        onClick={() => act.book({
                          title: `${r.step.title}: ${h.name}`,
                          assigneeId: r.assigneeId, dueDate: r.dueOn,
                        note: r.step.note },
                        { idea: IDEA, kind: "step-book", ref: h.key,
                          data: { stepId: r.step.id } },
                        "Task booked for the owner.")}>
                        Book a task</button>)}
                  </div>)}
                {r.taskId !== null && r.state !== "done" && (
                  <span className={s.meta}>Task booked.</span>)}
              </div>
            </li>);
        })}
      </ol>
      <p className={s.meta}>
        <a href={itemHref("desk", deskItemId("landing", h.key))}>
          Open this plan as a record</a>
      </p>
      <Basis>The list is the company's own, with dates counted from the
        start date. It does not say what any authority requires; the PRO
        desk files anything that goes to one.</Basis>
    </Page>
  );
}
