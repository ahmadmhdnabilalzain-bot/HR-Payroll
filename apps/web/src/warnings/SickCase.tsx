import { useState } from "react";
import { isDeclineReason } from "../demo/decline-reason";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageFoot, PageHead, StatusPill, type StatusTone }
  from "../ui/templates";
import { useToast } from "../ui/Toast";
import { CaseActions, Written } from "./CaseActions";
import { mayAct, ownCase, STATUS_KEY } from "./model";
import { checklistOf, LAW_LINKS, unpaidSickByMisconduct, monthOf }
  from "./sick";
import { groundKey } from "./SickRaise";
import { eventWord, sickT } from "./sickWords";
import { sickMayDecide, type CaseStatus, type WarnCase } from "./state";
import k from "./sick.module.css";
import s from "./warnings.module.css";

const TONE: Record<CaseStatus, StatusTone> = { booked: "warn",
  issued: "done", declined: "neutral", revoked: "stop" };

/** HR's own working page of the checklist: tick what is held. */
function Checklist(p: { c: WarnCase; edit: boolean }) {
  const { lang } = useLocale();
  const say = sickT(lang);
  const { state, data, dispatch } = useDemo();
  const toast = useToast();
  const x = p.c.sick;
  const [auth, setAuth] = useState(x?.authorityReport === true);
  const [med, setMed] = useState(x?.medicalReport === true);
  const [aware, setAware] = useState(x?.awareness === true);
  if (x === undefined) return null;
  const rows = checklistOf(p.c);
  const tick = (id: string): boolean | undefined =>
    id === "authority" ? auth : id === "medical" ? med
      : id === "awareness" ? aware : undefined;
  return (
    <div className={s.block}>
      <h2 className={s.h2}>{say("evidenceTitle")}</h2>
      <ul className={s.list} data-testid="sick-checklist">
        {rows.map((r) => {
          const label = say(r.id === "authority" ? "chk_authority"
            : r.id === "awareness" ? "chk_awareness"
              : r.id === "statement" ? "chk_statement" : "chk_medical");
          const t = tick(r.id);
          return (
            <li key={r.id} className={s.line}>
              {p.edit && t !== undefined ? (
                <label className={k.opt}>
                  <input type="checkbox" checked={t} onChange={(e) =>
                    (r.id === "authority" ? setAuth
                      : r.id === "awareness" ? setAware : setMed)(
                      e.target.checked)} />
                  {label}</label>
              ) : <span>{label}</span>}
              <span className={s.lineEnd}>
                {`${say(r.held ? "heldYes" : "heldNo")} · ${say(
                  r.required ? "required" : "optional")}`}</span>
            </li>);
        })}
      </ul>
      {p.edit && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              dispatch({ type: "warn-sick-evidence", id: p.c.id,
                authorityReport: auth, medicalReport: med,
                awareness: aware, on: data.people.asOf,
                by: personFor(data, state.role) });
              toast.show(say("toastEvidence"));
            }}>{say("evidenceSave")}</button>
        </div>)}
    </div>
  );
}

/** HR's finding, recorded after the statement and the evidence. */
function FindingForm(p: { c: WarnCase }) {
  const { lang } = useLocale();
  const say = sickT(lang);
  const { state, data, dispatch } = useDemo();
  const toast = useToast();
  const [unpaid, setUnpaid] = useState(false);
  const [days, setDays] = useState<string[]>(p.c.evidence);
  const [note, setNote] = useState("");
  const noStatement = p.c.statement === null;
  const noReport = unpaid && !sickMayDecide(p.c, true) && !noStatement;
  const ok = sickMayDecide(p.c, unpaid) && isDeclineReason(note) &&
    (!unpaid || days.length > 0);
  return (
    <div className={s.block}>
      <h2 className={s.h2}>{say("findingLabel")}</h2>
      <label className={k.opt}>
        <input type="radio" name="sick-finding" checked={!unpaid}
          onChange={() => setUnpaid(false)} />{say("optPaid")}</label>
      <label className={k.opt}>
        <input type="radio" name="sick-finding" checked={unpaid}
          onChange={() => setUnpaid(true)} />{say("optUnpaid")}</label>
      {unpaid && (
        <fieldset className={s.block}>
          <legend className={s.label}>{say("findingDays")}</legend>
          {p.c.evidence.map((d) => (
            <label key={d} className={k.opt}>
              <input type="checkbox" checked={days.includes(d)}
                onChange={(e) => setDays(e.target.checked
                  ? [...days, d] : days.filter((x) => x !== d))} />
              {formatDate(d, lang)}</label>))}
        </fieldset>)}
      <div className={s.field}>
        <label className={s.label} htmlFor="sick-note">
          {say("findingNote")}</label>
        <textarea id="sick-note" className={s.area} value={note}
          onChange={(e) => setNote(e.target.value)} />
      </div>
      {noStatement && <p className={s.muted}>{say("needStatement")}</p>}
      {noReport && <p className={s.muted}>{say(p.c.sick?.ground ===
        "safety-breach" ? "needAwareness" : "needAuthority")}</p>}
      <div className={s.row}>
        <button type="button" disabled={!ok}
          className={`${b.btn} ${b.primary}`} onClick={() => {
            dispatch({ type: "warn-sick-decide", id: p.c.id, unpaid,
              days, note, on: data.people.asOf,
              by: personFor(data, state.role) });
            toast.show(say("toastFinding"));
          }}>{say("record")}</button>
      </div>
    </div>
  );
}

/** What a person may do on a sick-leave case, in place (the page and
 * the item page's fix). After sign-off the warnings steps are shared:
 * grievance, answer, take-back. */
export function SickActions(p: { c: WarnCase }) {
  const { lang, t } = useLocale();
  const say = sickT(lang);
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const c = p.c;
  if (c.sick === undefined) return null;
  if (c.status !== "booked") return <CaseActions k={c} />;
  const hr = mayAct(data, state, c.employeeId);
  const own = ownCase(data, state, c) && !state.readOnly;
  const me = personFor(data, state.role);
  const on = data.people.asOf;
  return (
    <div className={s.block}>
      {c.statement === null && (own || hr) && (
        <Written id="warn-statement" label={own
          ? t("warnings.statementOwn") : t("warnings.statementFor")}
        button={t("warnings.recordStatement")} onSend={(text) => {
          dispatch({ type: "warn-statement", id: c.id, text, on, by: me,
            forPerson: !own });
          toast.show(t("warnings.toastStatement"));
        }} />)}
      {hr && c.sick.finding === null && <FindingForm c={c} />}
      {hr && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={c.sick.finding === null} onClick={() => {
              dispatch({ type: "warn-issue", id: c.id, on, by: me });
              toast.show(say("toastSigned"));
            }}>{say("signOff")}</button>
          {c.sick.finding === null && <span className={s.muted}>
            {say("needFinding")}</span>}
        </div>)}
    </div>
  );
}

/** The "Rules used" drawer: the article numbers as we read them, with
 * the official pages. A plain disclosure: content is on the page, open
 * or shut, and never depends on motion. */
export function SickRules() {
  const { lang } = useLocale();
  const say = sickT(lang);
  return (
    <details className={k.box} data-testid="sick-rules">
      <summary className={k.sum}>{say("rulesOpen")}</summary>
      <div className={k.body}>
        <p>{say("rulesIntro")}</p>
        <p>{say("rule1")}</p>
        <p>{say("rule2")}</p>
        <p>{say("rule3")}</p>
        {LAW_LINKS.map((l) => (
          <p key={l.id}><a href={l.href} target="_blank" rel="noreferrer">
            {say(l.id === "dl" ? "linkDl" : "linkEr")}</a></p>))}
      </div>
    </details>
  );
}

/** `#/warnings/<id>` for a sick-leave case. */
export function SickCasePage(p: { c: WarnCase }) {
  const { lang, t } = useLocale();
  const say = sickT(lang);
  const { data, state } = useDemo();
  const c = p.c;
  const x = c.sick;
  const hrView = state.role === "hr" || state.role === "gm";
  const back = hrView ? { label: t("warnings.title"),
    href: hrefOf("warnings") } : { label: t("warnings.myTitle"),
    href: hrefOf("warnings", "person", personFor(data, state.role)) };
  if (x === undefined) return null;
  const day = (iso: string): string => formatDate(iso, lang);
  const nm = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const f = x.finding;
  const shown = f !== null && (hrView || c.status === "issued" ||
    c.status === "revoked");
  const months = [...new Set(c.evidence.map(monthOf))];
  const flagged = months.flatMap((m) => unpaidSickByMisconduct(state,
    c.employeeId, m));
  const dates = (xs: readonly string[]): string =>
    xs.map(day).join(", ");
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="sc-h">
      <PageHead id="sc-h" title={say("caseHead", { name: nm(c.employeeId),
        ref: c.reference })} lede={say("caseLede")} back={back}
      badge={<StatusPill tone={TONE[c.status]} pill>
        {t(STATUS_KEY[c.status])}</StatusPill>} />
      <div className={s.split}>
        <div className={s.page}>
          <div className={s.block}>
            <h2 className={s.h2}>{say("groundTitle")}</h2>
            <p data-testid="sick-ground">{say("groundLine",
              { ground: say(groundKey(x.ground)) })}</p>
            <h2 className={s.h2}>{say("daysTitle")}</h2>
            <ul className={s.list}>
              {c.evidence.map((e) => (
                <li key={e} className={s.line}><span>{day(e)}</span></li>))}
            </ul>
            {hrView && (
              <p className={s.muted}>
                <a href={hrefOf("absence", "person", c.employeeId)}>
                  {say("openAbsence")}</a></p>)}
          </div>
          <Checklist c={c} key={`${c.id}:${c.events.length}`}
            edit={hrView && mayAct(data, state, c.employeeId) &&
              c.status === "booked" && f === null} />
          <div className={s.block}>
            <h2 className={s.h2}>{t("warnings.statementTitle")}</h2>
            {c.statement === null
              ? <p className={s.muted}>{t("warnings.noStatement")}</p>
              : (
                <>
                  <p data-testid="warn-statement">{c.statement.text}</p>
                  <p className={s.muted}>{t(c.statement.forPerson
                    ? "warnings.statementByHr"
                    : "warnings.statementByPerson",
                  { name: nm(c.statement.by),
                    day: day(c.statement.on) })}</p>
                </>)}
          </div>
          <div className={s.block}>
            <h2 className={s.h2}>{say("findingTitle")}</h2>
            {!shown || f === null
              ? <p className={s.muted}>{say("findingNone")}</p>
              : (
                <>
                  <p data-testid="sick-finding">{f.unpaid
                    ? say("findingUnpaid", { count: f.days.length,
                      dates: dates(f.days) }) : say("findingPaid")}</p>
                  <p>{f.note}</p>
                  <p className={s.muted}>{say("findingBy",
                    { name: nm(f.by), day: day(f.on) })}</p>
                </>)}
          </div>
          {c.grievance !== null && (
            <div className={s.block}>
              <h2 className={s.h2}>{t("warnings.grievanceTitle")}</h2>
              <p data-testid="warn-grievance">{c.grievance.text}</p>
              <h2 className={s.h2}>{t("warnings.outcomeTitle")}</h2>
              {c.outcome === null
                ? <p className={s.muted}>{t("warnings.noOutcome")}</p>
                : <p data-testid="warn-outcome">{c.outcome.text}</p>}
            </div>)}
          {c.status === "revoked" && (
            <div className={s.block}>
              <h2 className={s.h2}>{t("warnings.revokedWhy")}</h2>
              <p>{c.reason}</p>
            </div>)}
          <div className={s.block}>
            <h2 className={s.h2}>{t("warnings.historyTitle")}</h2>
            <ol className={s.history}>
              {c.events.map((e, i) => (
                <li key={`${e.kind}${i}`}>{day(e.on)}{": "}
                  {eventWord(lang, e.kind)}</li>))}
            </ol>
          </div>
          <SickRules />
        </div>
        <aside className={s.block} aria-label={t("warnings.actionsTitle")}>
          <h2 className={s.h2}>{t("warnings.actionsTitle")}</h2>
          <dl className={s.facts}>
            <dt>{t("warnings.booked")}</dt>
            <dd>{day(c.bookedOn)}</dd>
            {hrView && (
              <>
                <dt>{say("effectTitle")}</dt>
                <dd data-testid="sick-effect">{flagged.length > 0
                  ? say("effectOn", { count: flagged.length,
                    dates: dates(flagged) })
                  : c.status === "booked" ? say("effectPending")
                    : say("effectNone")}</dd>
              </>)}
          </dl>
          {hrView && <p className={s.muted}>{say("effectNote")}</p>}
          <SickActions c={c} />
        </aside>
      </div>
      <PageFoot />
    </section>
  );
}
