import { useState } from "react";
import { fils } from "@payroll/engine";
import { Explainable } from "../components/explain";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip, type KitTone } from "../ui/kit";
import { PageHead } from "../ui/templates";
import { buildDraft } from "./calc";
import { draftExplain } from "./explain";
import type { InvoiceDraftHandoff } from "./handoff";
import { draftsHref, modeKey, overviewHref, PeriodStep, useWords }
  from "./parts";
import { PROJECTS } from "./seed";
import { basisOf, mayDraft, seesAll, visibleEntries } from "./select";
import { draftId, standing } from "./state";
import s from "./billing.module.css";

const F = (n: number) => fils(BigInt(n));

const TONE: Record<InvoiceDraftHandoff["status"], KitTone> = {
  draft: "attention", "handed-over": "positive", withdrawn: "neutral" };
const WORD = { draft: "billing.statusDraft",
  "handed-over": "billing.statusHanded",
  withdrawn: "billing.statusWithdrawn" } as const;

function DraftRecord(p: { d: InvoiceDraftHandoff; onSaid(m: string): void }) {
  const w = useWords();
  const { t, name, hours } = w;
  const { data, state, dispatch } = useDemo();
  const d = p.d;
  const me = personFor(data, state.role);
  const stamp = { by: me, on: data.people.asOf };
  const pj = PROJECTS.find((x) => x.id === d.project.id);
  const nm = w.recordNames(d);
  const c = { t, name, project: nm.project, period: d.period,
    signedOnly: d.signedOffOnly };
  return (
    <li data-draft={d.id} data-status={d.status}>
      <Card variant="flat" pad="md" container className={s.recordCard}>
      <div className={s.recordHead}>
        <span className={s.who}>{d.id}
          <span className={s.sub}>{nm.client}, {nm.project},
            {" "}{d.period}</span></span>
        <StatusChip tone={TONE[d.status]}>{t(WORD[d.status])}
        </StatusChip>
      </div>
      <ul className={s.lines} aria-label={t("billing.linesFor",
        { id: d.id })}>
        {d.lines.map((l) => (
          <li key={l.person} className={s.line}>
            <span>{name(l.person)}</span>
            <span className={s.num}>{hours(l.minutes)}</span>
            <span className={s.num}><Money value={F(l.rateFils)}
              size="sm" /></span>
            <span className={s.num}><Money value={F(l.amountFils)}
              size="sm" /></span>
          </li>
        ))}
      </ul>
      <div className={s.recordHead}>
        <span>{t("billing.totalLabel")}:{" "}
          <Explainable explanation={draftExplain(d, c)}>
            <Money value={F(d.totalFils)} /></Explainable></span>
        <span className={s.sub}>{t("billing.recordLines",
          { n: d.lines.length })}
        {pj === undefined ? "" : `, ${t("billing.rounding",
          { mode: t(modeKey(d.rounding)) })}`}</span>
      </div>
      <p className={s.quiet}>
        {t("billing.madeLine", { name: name(d.createdBy),
          date: d.createdOn })}
        {d.handedBy !== null && d.handedOn !== null ? ` ${t(
          "billing.handedLine", { name: name(d.handedBy),
            date: d.handedOn })}` : ""}
        {d.withdrawnBy !== null && d.withdrawnOn !== null ? ` ${t(
          "billing.withdrawnLine", { name: name(d.withdrawnBy),
            date: d.withdrawnOn })}` : ""}</p>
      {mayDraft(state) && d.status !== "withdrawn" && (
        <div className={s.actions}>
          {d.status === "draft" && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => {
                dispatch({ type: "bill-hand", id: d.id, stamp });
                p.onSaid(t("billing.handedDone", { id: d.id }));
              }}>{t("billing.handTo")}</button>)}
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              dispatch({ type: "bill-withdraw", id: d.id, stamp });
              p.onSaid(t("billing.withdrawnDone", { id: d.id }));
            }}>{t("billing.withdraw")}</button>
        </div>)}
      </Card>
    </li>
  );
}

/** `#/billing/drafts[/<month>]`: the month's projects that can have a
 * draft record, and every record made so far. Handing a record to
 * finance only marks it; nothing is posted or invoiced. */
export function Drafts(p: { period: string }) {
  const w = useWords();
  const { t } = w;
  const { data, state, dispatch } = useDemo();
  const [said, setSaid] = useState("");
  const entries = visibleEntries(data, state);
  const me = personFor(data, state.role);
  const ready = PROJECTS.flatMap((pj) => {
    if (standing(state, pj.id, p.period) !== undefined) return [];
    const d = buildDraft(pj, entries, basisOf(data, state, p.period, true),
      w.recordFrom(pj, me, data.people.asOf));
    return d === null ? [] : [d];
  });
  return (
    <div className={s.page}>
      <PageHead title={t("billing.draftsTitle")}
        lede={t("billing.draftsLede")}
        back={{ label: t("billing.back"), href: overviewHref(p.period) }}
        meta={<PeriodStep period={p.period} hrefFor={draftsHref} />} />
      {!mayDraft(state) && <p className={s.quiet}>
        {t("billing.readOnly")}</p>}
      {seesAll(state.role) && mayDraft(state) && (
        <Card as="section" labelledBy="bill-ready" container
          className={s.block}>
          <SectionHeader level={2} id="bill-ready"
            title={t("billing.readyTitle")} count={`(${ready.length})`} />
          {ready.length === 0 ? <p className={s.quiet}>
            {t("billing.readyNone")}</p> : (
            <ul className={s.list}>
              {ready.map((d) => (
                <li key={d.project.id} className={`${s.row} ${s.rowTwo}`}>
                  <span className={s.who}>{w.recordNames(d).project}
                    <span className={s.sub}>{w.recordNames(d).client},
                      {" "}{d.period},{" "}
                      <Money value={F(d.totalFils)} size="sm" /></span>
                  </span>
                  <button type="button"
                    className={`${b.btn} ${b.secondary}`}
                    onClick={() => {
                      dispatch({ type: "bill-draft", draft: d });
                      setSaid(t("billing.draftMade", { id: draftId(
                        state.billSeq),
                      project: w.recordNames(d).project }));
                    }}>{t("billing.makeDraft")}</button>
                </li>
              ))}
            </ul>
          )}
        </Card>)}
      <Card as="section" labelledBy="bill-recs" container
        className={s.block}>
        <SectionHeader level={2} id="bill-recs"
          title={t("billing.draftsListTitle")}
          count={`(${state.billDrafts.length})`} />
        {state.billDrafts.length === 0 ? (
          <Card as="section" labelledBy="bill-none" informational
            variant="flat" pad="md">
            <SectionHeader level={3} id="bill-none"
              title={t("billing.draftsNone")} />
            <p className={s.quiet}>{t("billing.draftsNoneWhy")}</p>
            <h4 className={s.how}>{t("tpl.guideHow")}</h4>
            <ol className={s.steps}>
              <li>{t("billing.draftsNoneS1")}</li>
              <li>{t("billing.draftsNoneS2")}</li>
              <li>{t("billing.draftsNoneS3")}</li>
            </ol>
          </Card>) : (
          <ul className={s.stack}>
            {state.billDrafts.map((d) => (
              <DraftRecord key={d.id} d={d} onSaid={setSaid} />))}
          </ul>)}
        <p className={s.quiet}>{t("billing.taxNote")}</p>
        <p className={s.status} role="status">{said}</p>
      </Card>
    </div>
  );
}
