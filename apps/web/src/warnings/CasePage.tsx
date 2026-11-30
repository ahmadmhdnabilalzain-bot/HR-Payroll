import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { DownloadPdf } from "../pdf";
import b from "../ui/button.module.css";
import { PageFoot, PageHead, StatusPill, type StatusTone }
  from "../ui/templates";
import { CaseActions } from "./CaseActions";
import { heldLetter, ruleWord, rungWord } from "./letter";
import { imposeLeft, mayAct, STATUS_KEY, visibleCases } from "./model";
import { warningPdf } from "./pdf";
import { eventWord } from "./sickWords";
import { SickCasePage } from "./SickCase";
import type { CaseStatus, WarnCase } from "./state";
import s from "./warnings.module.css";

export const TONE: Record<CaseStatus, StatusTone> = { booked: "warn",
  issued: "done", declined: "neutral", revoked: "stop" };

/** The letter as it will be held: read it, or (HR, before sign-off)
 * change either language's wording. */
function LetterBlock(p: { k: WarnCase }) {
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const [editing, setEditing] = useState(false);
  const held = (l: "en" | "ar"): string => heldLetter(data, p.k, l);
  const [en, setEn] = useState(() => held("en"));
  const [ar, setAr] = useState(() => held("ar"));
  const may = p.k.status === "booked" && mayAct(data, state,
    p.k.employeeId);
  return (
    <div className={s.block}>
      <h2 className={s.h2}>{t("warnings.letterTitle")}</h2>
      {editing ? (
        <>
          <div className={s.field}>
            <label className={s.label} htmlFor="wl-en">
              {t("warnings.letterEn")}</label>
            <textarea id="wl-en" className={`${s.area} ${s.letterEdit}`}
              value={en} onChange={(e) => setEn(e.target.value)} />
          </div>
          <div className={s.field}>
            <label className={s.label} htmlFor="wl-ar">
              {t("warnings.letterAr")}</label>
            <textarea id="wl-ar" dir="rtl"
              className={`${s.area} ${s.letterEdit}`} value={ar}
              onChange={(e) => setAr(e.target.value)} />
          </div>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={en.trim() === "" || ar.trim() === ""}
              onClick={() => {
                dispatch({ type: "warn-letter", id: p.k.id,
                  letter: { en, ar } });
                setEditing(false);
              }}>{t("warnings.saveLetter")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setEditing(false)}>
              {t("warnings.cancel")}</button>
          </div>
        </>
      ) : (
        <>
          <pre className={s.letter} data-testid="warn-letter"
            dir={lang === "ar" ? "rtl" : "ltr"}>{held(lang)}</pre>
          <p className={s.muted}>{p.k.edited ? t("warnings.letterEdited")
            : t("warnings.letterPrepared")}</p>
          <div className={s.row}>
            {may && <button type="button"
              className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                setEn(held("en"));
                setAr(held("ar"));
                setEditing(true);
              }}>{t("warnings.editLetter")}</button>}
            {p.k.status !== "declined" && (
              <DownloadPdf doc={() => warningPdf(data, p.k)}
                filename={`warning-${p.k.reference}.pdf`} />)}
          </div>
          <p className={s.muted}>{t("warnings.pdfNote")}</p>
        </>
      )}
    </div>
  );
}

/** `#/warnings/<id>`: one case: what was seen, the statement, the
 * letter, the grievance and the history. The person reads their own. */
export function CasePage(p: { id: string }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const k = visibleCases(data, state).find((x) => x.id === p.id);
  const hrView = state.role === "hr" || state.role === "gm";
  const back = hrView ? { label: t("warnings.title"),
    href: hrefOf("warnings") } : { label: t("warnings.myTitle"),
    href: hrefOf("warnings", "person", personFor(data, state.role)) };
  if (k === undefined) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={t("warnings.caseTitle")} back={back} />
        <p className={s.note} role="status">{t("warnings.notFound")}</p>
        <PageFoot />
      </section>
    );
  }
  if (k.sick !== undefined) return <SickCasePage c={k} />;
  const day = (iso: string): string => formatDate(iso, lang);
  const nm = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const left = imposeLeft(k, state.warnSettings.imposeDays,
    data.people.asOf);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="wc-h">
      <PageHead id="wc-h" title={t("warnings.caseHead",
        { name: nm(k.employeeId), ref: k.reference })} back={back}
      badge={<StatusPill tone={TONE[k.status]} pill>
        {t(STATUS_KEY[k.status])}</StatusPill>} />
      <div className={s.split}>
        <div className={s.page}>
          <div className={s.block}>
            <h2 className={s.h2}>{t("warnings.evidence")}</h2>
            <p>{t("warnings.seenLine", { count: k.evidence.length,
              days: k.windowDays, rule: ruleWord(k.ruleId, lang) })}</p>
            <ul className={s.list}>
              {k.evidence.map((e) => (
                <li key={e} className={s.line}><span>{day(e)}</span></li>))}
            </ul>
            {hrView && (
              <p className={s.muted}>
                <a href={hrefOf("absence", "person", k.employeeId)}>
                  {t("warnings.openAbsence")}</a>{" · "}
                <a href={hrefOf("time-off", "attendance")}>
                  {t("warnings.openAttendance")}</a></p>)}
          </div>
          {k.status === "declined" ? (
            <div className={s.block}>
              <h2 className={s.h2}>{t("warnings.declinedWhy")}</h2>
              <p>{k.reason}</p>
            </div>
          ) : (
            <>
              <div className={s.block}>
                <h2 className={s.h2}>{t("warnings.statementTitle")}</h2>
                {k.statement === null
                  ? <p className={s.muted}>{t("warnings.noStatement")}</p>
                  : (
                    <>
                      <p data-testid="warn-statement">{k.statement.text}</p>
                      <p className={s.muted}>{t(k.statement.forPerson
                        ? "warnings.statementByHr"
                        : "warnings.statementByPerson",
                      { name: nm(k.statement.by),
                        day: day(k.statement.on) })}</p>
                    </>)}
              </div>
              <LetterBlock k={k} key={`${k.id}:${k.edited}`} />
              {k.grievance !== null && (
                <div className={s.block}>
                  <h2 className={s.h2}>{t("warnings.grievanceTitle")}</h2>
                  <p data-testid="warn-grievance">{k.grievance.text}</p>
                  <p className={s.muted}>{day(k.grievance.on)}</p>
                  <h2 className={s.h2}>{t("warnings.outcomeTitle")}</h2>
                  {k.outcome === null
                    ? <p className={s.muted}>
                      {t("warnings.noOutcome")}</p>
                    : <p data-testid="warn-outcome">{k.outcome.text}</p>}
                </div>)}
              {k.status === "revoked" && (
                <div className={s.block}>
                  <h2 className={s.h2}>{t("warnings.revokedWhy")}</h2>
                  <p>{k.reason}</p>
                </div>)}
            </>)}
          <div className={s.block}>
            <h2 className={s.h2}>{t("warnings.historyTitle")}</h2>
            <ol className={s.history}>
              {k.events.map((e, i) => (
                <li key={`${e.kind}${i}`}>{day(e.on)}{": "}
                  {eventWord(lang, e.kind)}</li>))}
            </ol>
          </div>
        </div>
        <aside className={s.block} aria-label={t("warnings.actionsTitle")}>
          <h2 className={s.h2}>{t("warnings.actionsTitle")}</h2>
          <dl className={s.facts}>
            <dt>{t("warnings.step")}</dt>
            <dd>{rungWord(k.rung, lang)}</dd>
            <dt>{t("warnings.booked")}</dt>
            <dd>{day(k.bookedOn)}</dd>
            {k.nextRung !== null && !k.ladderEnded && (
              <>
                <dt>{t("warnings.nextStep")}</dt>
                <dd>{rungWord(k.nextRung, lang)}</dd>
              </>)}
            {left !== null && k.status === "booked" && (
              <>
                <dt>{t("warnings.imposeClock")}</dt>
                <dd>{left >= 0 ? t("warnings.daysLeft", { count: left })
                  : t("warnings.daysPast", { count: -left })}</dd>
              </>)}
          </dl>
          {k.ladderEnded && <p className={s.note} role="status">
            {t("warnings.ladderEnded")}</p>}
          <CaseActions k={k} />
        </aside>
      </div>
      <PageFoot />
    </section>
  );
}
