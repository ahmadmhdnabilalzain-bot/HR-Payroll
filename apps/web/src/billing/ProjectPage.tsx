import { useState } from "react";
import { fils } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { Banknote, Clock, Target } from "../ui/kit/icons";
import { PageHead } from "../ui/templates";
import { billable, buildDraft, hoursOf, usedMinutes } from "./calc";
import { monthOf } from "./dates";
import { budgetExplain, hoursExplain, lineExplain, valueExplain }
  from "./explain";
import { Entries } from "./Entries";
import { LogForm } from "./LogForm";
import { draftsHref, modeKey, overviewHref, PeriodStep, ProjectStatusPill,
  projectHref, SignedToggle, useWords } from "./parts";
import { basisOf, mayDraft, projectOf, visibleEntries } from "./select";
import { draftId, standing } from "./state";
import s from "./billing.module.css";

const F = (n: number) => fils(BigInt(n));

/** `#/billing/project/<id>/<month>`: one project's hours, rates and
 * value for the month, each figure with its working, and the entry
 * point to make a draft hand-over record. */
export function ProjectPage(p: { id: string; period: string }) {
  const w = useWords();
  const { t, name, hours } = w;
  const { data, state, dispatch } = useDemo();
  const [signedOnly, setSignedOnly] = useState(true);
  const [said, setSaid] = useState("");
  const pj = projectOf(p.id);
  if (pj === undefined) return (
    <div className={s.page}>
      <PageHead title={t("billing.title")}
        back={{ label: t("billing.back"),
          href: overviewHref(p.period) }} />
      <p className={s.quiet}>{t("billing.projectsNone")}</p>
    </div>);
  const entries = visibleEntries(data, state)
    .filter((e) => e.projectId === pj.id);
  const shown = billable(pj, entries, basisOf(data, state, p.period,
    signedOnly));
  const c = w.ctx(pj, p.period, signedOnly);
  const used = usedMinutes(pj, entries);
  const perPerson = [...new Set(entries.filter((e) => e.billable)
    .map((e) => e.employeeId))].sort().map((id) => ({ employeeId: id,
    minutes: entries.filter((e) => e.billable && e.employeeId === id)
      .reduce((n, e) => n + e.minutes, 0) }));
  const me = personFor(data, state.role);
  const draft = buildDraft(pj, entries, basisOf(data, state, p.period,
    true), w.recordFrom(pj, me, data.people.asOf));
  const there = standing(state, pj.id, p.period);
  const month = entries.filter((e) => monthOf(e.date) === p.period);
  return (
    <div className={s.page}>
      <PageHead title={w.projectName(pj)}
        lede={`${t("billing.clientLine", { client: w.clientName(pj) })} ` +
          t("billing.projectLede")}
        back={{ label: t("billing.back"), href: overviewHref(p.period) }}
        badge={<ProjectStatusPill status={pj.status} />}
        meta={<PeriodStep period={p.period}
          hrefFor={(m) => projectHref(pj.id, m)} />} />
      <SignedToggle value={signedOnly} onChange={setSignedOnly} />
      <div className={s.tiles}>
        <div className={s.tileCell} data-testid="tile">
          <StatTile icon={Clock} label={t("billing.tileHours")}
            value={<Explainable explanation={hoursExplain(pj, shown, c)}>
              {hours(shown.billableMinutes)}</Explainable>} />
        </div>
        <div className={s.tileCell} data-testid="tile">
          <StatTile icon={Banknote} label={t("billing.tileValue")}
            value={<Explainable explanation={valueExplain(pj, shown, c)}>
              <Money value={F(shown.totalFils)} /></Explainable>} />
        </div>
        <div className={s.tileCell} data-testid="tile">
          <StatTile icon={Target} label={t("billing.colBudget")}
            value={<Explainable explanation={budgetExplain(pj, perPerson,
              c)}>{t(used > pj.budgetMinutes ? "billing.budgetOver"
              : "billing.budgetOf", { used: hoursOf(used),
              budget: hoursOf(pj.budgetMinutes) })}</Explainable>} />
        </div>
      </div>
      <Card as="section" labelledBy="bill-by" container className={s.block}>
        <SectionHeader level={2} id="bill-by"
          title={t("billing.byPersonTitle")} />
        <p className={s.quiet}>{t("billing.rounding",
          { mode: t(modeKey(pj.rounding)) })}</p>
        {shown.lines.length === 0 ? <p className={s.quiet}>
          {t("billing.noLines")}</p> : (
          <ul className={s.list}>
            <li className={`${s.row} ${s.rowHead}`} aria-hidden="true">
              <span>{t("billing.colPerson")}</span>
              <span>{t("billing.colRate")}</span>
              <span className={s.num}>{t("billing.colHours")}</span>
              <span className={s.num}>{t("billing.colValue")}</span>
              <span />
            </li>
            {shown.lines.map((l) => (
              <li key={l.employeeId} className={s.row}>
                <span className={s.who}>{name(l.employeeId)}
                  <span className={s.sub}>{l.rateFrom === null
                    ? t("billing.noRate") : t(l.rateFrom === "person"
                      ? "billing.rateOwn" : "billing.rateRole")}</span>
                </span>
                <span>{l.rateFils === null ? "" : (
                  <Money value={F(l.rateFils)} size="sm" />)}</span>
                <span className={s.num}>{hours(l.minutes)}</span>
                <span className={s.num}>{l.rateFils === null ? "" : (
                  <Explainable explanation={lineExplain(pj, l, c)}>
                    <Money value={F(l.amountFils)} size="sm" />
                  </Explainable>)}</span>
                <span />
              </li>
            ))}
          </ul>
        )}
        {shown.unpricedMinutes > 0 && <p className={s.quiet}>
          {t("billing.noRateNote", { hours: hoursOf(shown.unpricedMinutes)
          })}</p>}
        {mayDraft(state) && (there !== undefined ? (
          <p className={s.quiet}>{t("billing.draftExists")}{" "}
            <a href={draftsHref(p.period)}>{t("billing.draftsTitle")}</a>
          </p>
        ) : draft === null ? <p className={s.quiet}>
          {t("billing.draftNothing")}</p> : (
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => {
                dispatch({ type: "bill-draft", draft });
                setSaid(t("billing.draftMade", { id: draftId(
                  state.billSeq), project: w.projectName(pj) }));
              }}>{t("billing.makeDraft")}</button>
          </div>))}
        <p className={s.status} role="status">{said}</p>
      </Card>
      <Card as="section" labelledBy="bill-ent" container className={s.block}>
        <SectionHeader level={2} id="bill-ent"
          title={t("billing.entriesTitle")} />
        <Entries entries={month} by="person" />
      </Card>
      <LogForm defaultProject={pj.id} />
      <a className={`${b.btn} ${b.quiet}`}
        href={draftsHref(p.period)}>{t("billing.draftsTitle")}</a>
    </div>
  );
}
