import { useState } from "react";
import { fils } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { RowLink } from "../ui/RowLink";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { AlarmClock, Banknote, Clock, FileText } from "../ui/kit/icons";
import { billable, hoursOf, usedMinutes } from "./calc";
import { monthOf } from "./dates";
import { hoursExplain, rollupExplain, valueExplain } from "./explain";
import { overviewHref, PeriodStep, ProjectStatusPill, projectHref,
  SignedToggle, draftsHref, mineHref, useWords } from "./parts";
import { PROJECTS } from "./seed";
import { basisOf, visibleEntries } from "./select";
import { Waiting } from "./Waiting";
import s from "./billing.module.css";

const F = (n: number) => fils(BigInt(n));

/** `#/billing[/<month>]`: every project's billable hours and value for
 * the month, the budget used, and the timesheets still to sign off. */
export function Overview(p: { period: string }) {
  const w = useWords();
  const { t, hours } = w;
  const { data, state } = useDemo();
  const [signedOnly, setSignedOnly] = useState(true);
  const entries = visibleEntries(data, state);
  const rows = PROJECTS.filter((pj) => entries.some((e) =>
    e.projectId === pj.id && monthOf(e.date) === p.period)).map((pj) => {
    const all = billable(pj, entries, basisOf(data, state, p.period,
      false));
    const signed = billable(pj, entries, basisOf(data, state, p.period,
      true));
    return { pj, shown: signedOnly ? signed : all,
      waiting: all.billableMinutes - signed.billableMinutes,
      used: usedMinutes(pj, entries) };
  });
  const minutes = rows.reduce((n, r) => n + r.shown.billableMinutes, 0);
  const value = rows.reduce((n, r) => n + r.shown.totalFils, 0);
  const waiting = rows.reduce((n, r) => n + r.waiting, 0);
  const drafts = state.billDrafts.filter((d) => d.period === p.period &&
    d.status !== "withdrawn").length;
  const parts = rows.map((r) => ({ project: w.projectName(r.pj),
    minutes: r.shown.billableMinutes, fils: r.shown.totalFils }));
  const ex = { t, signedOnly };
  /** The waiting list is lower on this page: bring it into view. */
  const showWaiting = (): void => {
    const h = document.getElementById("bill-wait");
    h?.scrollIntoView({ block: "start" });
    h?.focus();
  };
  return (
    <div className={s.page}>
      <PageHead title={t("billing.title")} lede={t("billing.lede")}
        actions={(
          <a className={`${b.btn} ${b.secondary}`}
            href={draftsHref(p.period)}>{t("billing.draftsTitle")}</a>)}
        meta={<PeriodStep period={p.period} hrefFor={overviewHref} />} />
      <div className={s.bar}>
        <SignedToggle value={signedOnly} onChange={setSignedOnly} />
        <a className={`${b.btn} ${b.quiet}`} href={mineHref(p.period)}>
          {t("billing.mineTitle")}</a>
      </div>
      <p className={s.quiet}>{t("billing.signedOnlyHelp")}</p>
      <div className={s.tiles}>
        <div className={s.tileCell} data-testid="tile">
          <StatTile icon={Clock} label={t("billing.tileHours")}
            value={<span className={s.figure}><Explainable
              explanation={rollupExplain("hours", p.period, parts, ex)}>
              {hours(minutes)}</Explainable></span>} />
        </div>
        <div className={s.tileCell} data-testid="tile">
          <StatTile icon={Banknote} label={t("billing.tileValue")}
            value={<Explainable explanation={rollupExplain("value",
              p.period, parts, ex)}><Money value={F(value)} />
            </Explainable>} />
        </div>
        <RowLink className={s.tileCell} data-testid="tile"
          onActivate={showWaiting}>
          <StatTile icon={AlarmClock} label={t("billing.tileWaiting")}
            value={<span className={s.figure}>{hours(waiting)}</span>} />
        </RowLink>
        <div className={s.tileCell} data-testid="tile">
          <StatTile icon={FileText} label={t("billing.tileDrafts")}
            value={drafts} href={draftsHref(p.period)} />
        </div>
      </div>
      <Card as="section" labelledBy="bill-proj" container
        className={s.block}>
        <SectionHeader level={2} id="bill-proj"
          title={t("billing.projectsTitle")} />
        {rows.length === 0 ? <p className={s.quiet}>
          {t("billing.projectsNone")}</p> : (
          <ul className={s.list}>
            <li className={`${s.row} ${s.rowHead}`} aria-hidden="true">
              <span>{t("billing.colProject")}</span>
              <span>{t("billing.colStatus")}</span>
              <span>{t("billing.colBudget")}</span>
              <span className={s.num}>{t("billing.colHours")}</span>
              <span className={s.num}>{t("billing.colValue")}</span>
            </li>
            {rows.map((r) => {
              const c = w.ctx(r.pj, p.period, signedOnly);
              return (
                <li key={r.pj.id}>
                  <RowLink nested className={s.row}
                    href={projectHref(r.pj.id, p.period)}
                    label={w.projectName(r.pj)}>
                    <span className={s.who}>{w.projectName(r.pj)}
                      <span className={s.sub}>{w.clientName(r.pj)}</span>
                    </span>
                    <ProjectStatusPill status={r.pj.status} />
                    <span className={s.budget}>
                      {t(r.used > r.pj.budgetMinutes ? "billing.budgetOver"
                        : "billing.budgetOf", { used: hoursOf(r.used),
                        budget: hoursOf(r.pj.budgetMinutes) })}</span>
                    <span className={s.num}>
                      <Explainable explanation={hoursExplain(r.pj,
                        r.shown, c)}>{hours(r.shown.billableMinutes)}
                      </Explainable></span>
                    <span className={s.num}>
                      <Explainable explanation={valueExplain(r.pj,
                        r.shown, c)}><Money value={F(r.shown.totalFils)}
                        size="sm" /></Explainable></span>
                  </RowLink>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <Waiting period={p.period} />
    </div>
  );
}
