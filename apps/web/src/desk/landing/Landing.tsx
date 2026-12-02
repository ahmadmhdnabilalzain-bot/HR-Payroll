import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import {
  Card, KitIcon, StatTile, StatusChip,
} from "../../ui/kit";
import {
  CalendarDays, ChevronRight, Clock, ListChecks, UserPlus,
} from "../../ui/kit/icons";
import { useDesk } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, useDo } from "../ui";
import css from "./Landing.module.css";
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
  const { t } = useLocale();
  const c = useDesk();
  const { state } = useDemo();
  const hires = visibleHires(c, hiresOf(c));
  const [key] = p.rest;
  const plans = hires.map((h) => planOf(c, state, h));
  const one = key === undefined ? undefined
    : plans.find((x) => x.hire.key === key);
  if (key !== undefined && one === undefined) {
    return (
      <Page id="landing-na" title={t("swDesk.landingTitle")}
        lede={t("swDesk.landingNaLede")}
        back={{ label: t("swDesk.landingTitle"),
          href: hrefOf("desk", "landing") }}>
        <p><a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("desk", "landing")}>
          {t("swDesk.landingBackList")}</a></p>
      </Page>);
  }
  if (one !== undefined) return <PlanPage plan={one} />;
  return (
    <Page id="landing" title={t("swDesk.landingTitle")}
      state={plans.some((x) => x.overdue > 0)
        ? { word: t("swW2F.landingLateN", { count: String(plans.reduce(
          (n, x) => n + x.overdue, 0)) }), tone: "warning" }
        : { word: t("swW2F.landingOnTrack") }}
      lede={t("swDesk.landingLede")}>
      <div className={css.totals}>
        <StatTile flat icon={UserPlus} label={t("swDesk.landingStatNew")}
          value={plans.length} />
        <StatTile flat icon={Clock} tone="attention"
          label={t("swDesk.landingStatLate")}
          value={plans.reduce((n, x) => n + x.overdue, 0)} />
        <StatTile flat icon={CalendarDays}
          label={t("swDesk.landingStatWeek")}
          value={plans.reduce((n, x) => n + x.soon, 0)} />
      </div>
      {plans.length === 0 ? (
        <p className={css.muted}>{c.viewer.role === "employee"
          ? t("swDesk.landingEmptyEmployee")
          : t("swDesk.landingEmptyOther")}</p>
      ) : (
        <ul className={css.list} aria-label={t("swDesk.landingStatNew")}>
          {plans.map((x) => <Row key={x.hire.key} plan={x}
            today={c.asOf} />)}
        </ul>)}
      <Basis>{t("swDesk.landingBasis")}</Basis>
    </Page>
  );
}

function Row(p: { plan: Plan; today: string }) {
  const { t } = useLocale();
  const h = p.plan.hire;
  const next = p.plan.next;
  return (
    <li>
      <Card href={hrefOf("desk", "landing", h.key)} className={css.row}>
        <div className={css.rowHead}>
          <span className={css.name}>{h.name}</span>
          <StatusChip tone={p.plan.overdue > 0 ? "attention" : "neutral"}>
            {h.personId === null ? t("swDesk.landingNotStarted")
              : t("swDesk.landingStarted")}
          </StatusChip>
        </div>
        <span className={css.meta}>{t("swDesk.landingRowMeta", { role: h.role,
          day: formatDate(h.startOn, "en"),
          progress: progressWord(p.plan) })}</span>
        {next !== null && (
          <span className={css.meta}>{t("swDesk.landingNext",
            { title: next.step.title,
              day: formatDate(next.dueOn, "en") })}</span>)}
        <span className={css.chevron}>
          <KitIcon icon={ChevronRight} flip size={18} />
        </span>
      </Card>
    </li>
  );
}

function PlanPage(p: { plan: Plan }) {
  const { t } = useLocale();
  const c = useDesk();
  const act = useDo();
  const h = p.plan.hire;
  const mine = h.personId === c.viewer.me;
  const day = (iso: string): string => formatDate(iso, "en");
  return (
    <Page id="landing-plan" title={mine ? t("swDesk.landingMine")
      : t("swDesk.landingOne", { name: h.name })}
    state={p.plan.overdue > 0 ? { word: t("swW2F.landingLateN",
      { count: String(p.plan.overdue) }), tone: "warning" }
      : { word: t("swW2F.landingOnTrack") }}
    lede={t("swDesk.landingPlanLede", { role: h.role,
      day: day(h.startOn), progress: progressWord(p.plan) })}
    back={{ label: t("swDesk.landingTitle"),
      href: hrefOf("desk", "landing") }}
    actions={<DownloadDoc filename={`first-weeks-${h.key}`}
      doc={() => planDoc(p.plan, c.asOf)} />}>
      <div className={css.totals}>
        <StatTile flat icon={ListChecks}
          label={t("swDesk.landingStatDone")} value={p.plan.done} />
        <StatTile flat icon={Clock} tone="attention"
          label={t("swDesk.landingStatLate2")} value={p.plan.overdue} />
        <StatTile flat icon={CalendarDays}
          label={t("swDesk.landingStatWeek")} value={p.plan.soon} />
      </div>
      <Card container>
        <ol className={css.steps} aria-label={t("swDesk.landingSteps")}>
          {p.plan.rows.map((r, i) => {
            const can = mayAct(c.viewer, h, r.step.owner);
            const tone = r.state === "done" ? "positive"
              : r.state === "overdue" ? "attention"
                : r.state === "soon" ? "info" : "neutral";
            return (
              <li key={r.step.id} className={css.step}>
                <span className={`${css.mark} ${r.state === "done"
                  ? css.stepDone : ""}`} aria-hidden="true">
                  {r.state === "done" ? "✓" : String(i + 1)}</span>
                <div className={css.body}>
                  <p className={css.title}>{r.step.title}</p>
                  <p className={css.meta}>{t("swDesk.landingStepMeta", {
                    owner: r.ownerWord,
                    day: day(r.dueOn), note: r.step.note })}</p>
                </div>
                <div className={css.side}>
                  <StatusChip tone={tone}>{STATE_WORD[r.state]}
                  </StatusChip>
                  {r.state !== "done" && can && (
                    <div className={css.actions}>
                      <button type="button"
                        className={`${b.btn} ${b.quiet}`}
                        onClick={() => act.log({ idea: IDEA, kind:
                          "step-done", ref: h.key, data: { stepId:
                            r.step.id } }, t("swDesk.landingToastDone"))}>
                        {t("swDesk.landingMarkDone")}</button>
                      {r.taskId === null && r.step.owner !== "hire" && (
                        <button type="button"
                          className={`${b.btn} ${b.secondary}`}
                          onClick={() => act.book({
                            title: `${r.step.title}: ${h.name}`,
                            assigneeId: r.assigneeId, dueDate: r.dueOn,
                          note: r.step.note },
                          { idea: IDEA, kind: "step-book", ref: h.key,
                            data: { stepId: r.step.id } },
                          t("swDesk.landingToastBook"))}>
                          {t("swDesk.landingBookTask")}</button>)}
                    </div>)}
                  {r.taskId !== null && r.state !== "done" && (
                    <span className={css.meta}>
                      {t("swDesk.landingTaskBooked")}</span>)}
                </div>
              </li>);
          })}
        </ol>
      </Card>
      <p className={css.meta}>
        <a href={itemHref("desk", deskItemId("landing", h.key))}>
          {t("swDesk.landingOpenRecord")}</a>
      </p>
      <Basis>{t("swDesk.landingPlanBasis")}</Basis>
    </Page>
  );
}
