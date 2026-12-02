import { useState, type FormEvent } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey, T } from "../../i18n/t";
import {
  REGULATED_INTERVIEW,
  type EndKind,
  type RegulatedClass,
  type RegStep,
} from "./data";
import { regulator, regulatorIn } from "../../tenant/say";
import { Card, SectionHeader } from "../../ui/kit";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Empty, PageHead } from "../../ui/templates";
import { canExit, canRecordExit } from "./access";
import { exitInterviewDoc } from "./docs";
import { exitViewOf, type ExitView } from "./exitView";
import { css as s, dayText, ihref, Mark, NotAvailable, Notice, Strip }
  from "./parts";
import { useIntel, type Intel } from "./useIntel";

const CLASS_WORD: Record<RegulatedClass, MessageKey> = {
  "authorised-individual": "swIntelPeople.exitClassAuthorised",
  "material-risk-taker": "swIntelPeople.exitClassRiskTaker",
  none: "swIntelPeople.exitClassNone" };

const STATE_WORD: Record<RegStep["state"], MessageKey> = {
  done: "swIntelPeople.exitStateDone", open: "swIntelPeople.exitStateOpen",
  overdue: "swIntelPeople.exitStateOverdue",
  "not-needed": "swIntelPeople.exitStateNotNeeded" };

const dotOf = (x: RegStep["state"]): "done" | "open" | "warn" | "off" =>
  x === "done" ? "done" : x === "overdue" ? "warn" : x === "open" ? "open"
    : "off";

/** `#/intel/exit` (list) and `#/intel/exit/<person>` (one ending). */
export function ExitPage(p: { id?: string | undefined }) {
  const i = useIntel();
  if (!i.is.settings.flags["exit.regulated"] || !canExit(i.viewer)) {
    return <NotAvailable />;
  }
  return p.id === undefined ? <ExitList i={i} /> :
    <ExitRecordPage i={i} id={p.id} />;
}

function ExitList(p: { i: Intel }) {
  const { i } = p;
  const { t, lang } = useLocale();
  const flagged = i.d.people.people().filter((x) =>
    (i.is.regulated[x.id] ?? "none") !== "none");
  const rows = i.is.endings.map((e) => exitViewOf(i, e.employeeId))
    .filter((v): v is ExitView => v !== null);
  const open = rows.reduce((n, v) => n + v.steps.filter((x) =>
    x.state === "open" || x.state === "overdue").length, 0);
  return (
    <section className={s.page} aria-labelledby="ex-h">
      <PageHead id="ex-h" title={t("swIntelPeople.exitTitle")}
        state={open > 0 ? { word: t("swW2A.exitStateStepsOpen", { n: open }),
          tone: "warning" }
          : { word: t("swW2A.stateUpToDate"), tone: "success" }}
        lede={t("swIntelPeople.exitLede",
          { regulator: regulatorIn(lang) })}
        back={{ label: t("swIntelPeople.exitBackMoves"),
          href: "#/people/moves/leavers" }} />
      <Strip items={[[t("swIntelPeople.exitEndingsHead"), rows.length],
        [t("swIntelPeople.exitRegulatedPeople"), flagged.length],
        [t("swIntelPeople.exitStatStepsOpen"), open]]} />
      <Card as="section" labelledBy="ex-endings" container>
        <SectionHeader level={2} id="ex-endings"
          title={t("swIntelPeople.exitEndingsHead")} />
        {rows.length === 0 ? <Empty compact
          title={t("swW2A.exitEmptyTitle")}
          why={t("swW2A.exitEmptyWhy")} /> : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <caption className="visually-hidden">
                {t("swIntelPeople.exitEndingsHead")}</caption>
              <thead><tr>
                <th scope="col">{t("swIntelPeople.exitColPerson")}</th>
                <th scope="col">{t("swIntelPeople.exitColRegulatedAs")}</th>
                <th scope="col">{t("swIntelPeople.exitColEnding")}</th>
                <th scope="col">{t("swIntelPeople.exitColLastDay")}</th>
                <th scope="col">{t("swIntelPeople.exitColSteps")}</th>
                <th scope="col">{t("swIntelPeople.exitColClearance")}</th>
              </tr></thead>
              <tbody>
                {rows.map((v) => (
                  <tr key={v.record.employeeId}>
                    <td><a className={s.link}
                      href={ihref("exit", v.record.employeeId)}>
                      {v.name}</a></td>
                    <td>{t(CLASS_WORD[v.record.regulated])}</td>
                    <td>{v.record.endKind === "resignation"
                      ? t("swIntelPeople.exitKindResignation")
                      : t("swIntelPeople.exitKindTermination")}</td>
                    <td>{v.record.lastDay === null
                      ? t("swIntelPeople.exitNotSet")
                      : dayText(v.record.lastDay)}</td>
                    <td>{stepsText(v.steps, t)}</td>
                    <td>{v.clearance.text}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>)}
      </Card>
      <PlanEnding i={i} />
      <Flags i={i} />
    </section>
  );
}

const stepsText = (steps: RegStep[], t: T): string => {
  const need = steps.filter((x) => x.state !== "not-needed");
  return need.length === 0 ? t("swIntelPeople.exitStepsNone")
    : t("swIntelPeople.exitStepsDone", { done: need.filter((x) =>
      x.state === "done").length, total: need.length });
};

/** A what-if: the steps of an ending that has not happened. It adds
 * no leaver and no settlement; it lives in this slice only. */
function PlanEnding(p: { i: Intel }) {
  const { i } = p;
  const { t } = useLocale();
  const [id, setId] = useState("");
  const [kind, setKind] = useState<EndKind>("termination");
  const [day, setDay] = useState("");
  const free = i.d.people.people().filter((x) => x.status !== "left" &&
    !i.is.endings.some((e) => e.employeeId === x.id));
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (id === "" || day === "") return;
    i.do({ type: "draft-ending", employeeId: id, endKind: kind,
      regulated: i.is.regulated[id] ?? "none", lastDay: day });
    location.hash = ihref("exit", id);
  };
  return (
    <Card as="section" labelledBy="ex-plan" container>
      <form onSubmit={submit} aria-labelledby="ex-plan">
        <SectionHeader level={3} id="ex-plan"
          title={t("swIntelPeople.exitPlanHead")} />
        <p className={s.muted}>{t("swIntelPeople.exitPlanLede")}</p>
        <div className={s.form}>
          <label className={s.field}>{t("swIntelPeople.exitColPerson")}
            <select className={s.input} value={id}
              onChange={(e) => setId(e.target.value)}>
              <option value="">{t("swIntelPeople.exitChoosePerson")}</option>
              {free.map((x) => <option key={x.id} value={x.id}>
                {x.name.en}, {t(CLASS_WORD[i.is.regulated[x.id] ?? "none"])}
              </option>)}
            </select></label>
          <label className={s.field}>{t("swIntelPeople.exitKindQuestion")}
            <select className={s.input} value={kind}
              onChange={(e) => setKind(e.target.value as EndKind)}>
              <option value="termination">
                {t("swIntelPeople.exitKindCompanyEnds")}</option>
              <option value="resignation">
                {t("swIntelPeople.exitKindPersonResigns")}</option>
            </select></label>
          <label className={s.field}>{t("swIntelPeople.exitPlannedDay")}
            <input className={s.input} type="date" value={day}
              onChange={(e) => setDay(e.target.value)} /></label>
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={id === "" || day === "" || !canRecordExit(i.viewer)}>
              {t("swIntelPeople.exitShowSteps")}</button>
          </div>
        </div>
      </form>
    </Card>
  );
}

/** HR enters who is regulated; the product never infers it. */
function Flags(p: { i: Intel }) {
  const { i } = p;
  const { t, lang } = useLocale();
  const rows = i.d.people.people().filter((x) => x.status !== "left");
  const edit = canRecordExit(i.viewer);
  return (
    <Card as="section" labelledBy="ex-who" container>
      <SectionHeader level={2} id="ex-who"
        title={t("swIntelPeople.exitWhoHead")} />
      <p className={s.muted}>{t("swIntelPeople.exitWhoLede",
          { regulator: regulatorIn(lang) })}</p>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">
            {t("swIntelPeople.exitRegulatedPeople")}</caption>
          <thead><tr>
            <th scope="col">{t("swIntelPeople.exitColPerson")}</th>
            <th scope="col">{t("swIntelPeople.exitColRole")}</th>
            <th scope="col">{t("swIntelPeople.exitColRegulatedAs")}</th>
          </tr></thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.id}>
                <td>{x.name.en}</td><td>{x.role.en}</td>
                <td>
                  <select className={s.input} disabled={!edit}
                    aria-label={t("swIntelPeople.exitRegulatedAria",
                      { name: x.name.en })}
                    value={i.is.regulated[x.id] ?? "none"}
                    onChange={(e) => {
                      i.do({ type: "set-regulated", employeeId: x.id,
                        value: e.target.value as RegulatedClass });
                      i.audit("people.regulated-flag-set",
                        "Regulated role flag", `HR set a regulated role ` +
                        `flag for ${x.name.en}.`);
                    }}>
                    {(Object.keys(CLASS_WORD) as RegulatedClass[]).map(
                      (c) => <option key={c} value={c}>
                        {t(CLASS_WORD[c])}</option>)}
                  </select>
                </td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ExitRecordPage(p: { i: Intel; id: string }) {
  const { t } = useLocale();
  const v = exitViewOf(p.i, p.id);
  if (v === null) {
    return <NotAvailable why={t("swIntelPeople.exitNoEnding")} />;
  }
  return (
    <section className={s.page} aria-labelledby="exr-h">
      <PageHead id="exr-h" title={v.name}
        lede={t("swIntelPeople.exitRecordLede", { title: v.title,
          kind: t(CLASS_WORD[v.record.regulated]) })}
        back={{ label: t("swIntelPeople.exitTitle"), href: ihref("exit") }} />
      <ExitPanel id={p.id} />
    </section>
  );
}

/** The steps, the settlement beside its clearance, the access tasks.
 * Used on the exit page and as a tab of the leaver's record. */
export function ExitPanel(p: { id: string }) {
  const i = useIntel();
  const { t, lang } = useLocale();
  const v = exitViewOf(i, p.id);
  if (v === null) return <p className={s.muted}>
    {t("swIntelPeople.exitNoEnding")}</p>;
  const canWrite = canRecordExit(i.viewer);
  const plan = v.leaverId === null;
  return (
    <div className={s.section}>
      <Beside v={v} />
      {v.steps.length > 0 && (
        <Card as="section" labelledBy="ex-steps" container>
          <SectionHeader level={2} id="ex-steps"
            title={t("swIntelPeople.exitStepsHead",
              { regulator: regulatorIn(lang) })} />
          {v.steps.map((st) => (
            <StepCard key={st.id} i={i} v={v} step={st} write={canWrite} />))}
        </Card>)}
      {plan && v.record.regulated !== "none" && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!canWrite || i.is.confirmed[p.id] === true}
            onClick={() => {
              i.do({ type: "confirm-last-day", employeeId: p.id });
              i.audit("people.exit-last-day-confirmed", "Planned ending",
                `HR confirmed the planned last working day for ${v.name}.`);
            }}>
            {i.is.confirmed[p.id] === true
              ? t("swIntelPeople.exitDayConfirmed")
              : t("swIntelPeople.exitConfirmDay")}</button>
          {i.is.note !== null && <span role="alert">{i.is.note}</span>}
        </div>)}
      <Access i={i} id={p.id} write={canWrite} />
    </div>
  );
}

function Beside(p: { v: ExitView }) {
  const { v } = p;
  const { t } = useLocale();
  return (
    <Card as="section" labelledBy="ex-settle" informational>
      <SectionHeader level={2} id="ex-settle"
        title={t("swIntelPeople.exitSettleHead")} />
      {v.beside === null || v.settlementFils === null ? (
        <p className={s.muted}>{t("swIntelPeople.exitNoSettlement",
          { text: v.clearance.text })}</p>) : (
        <Card variant="flat" informational>
          <div className={s.row}>
            <span>{t("swIntelPeople.exitSettleSoFar")}</span>
            <Money value={v.settlementFils as never} size="md" />
            <span className={s.muted}>{t("swIntelPeople.exitDue", {
              date: dayText(v.beside.dueOn),
              when: v.beside.dueInDays < 0
                ? t("swIntelPeople.exitDaysAgo",
                  { count: -v.beside.dueInDays })
                : t("swIntelPeople.exitDaysIn",
                  { count: v.beside.dueInDays }) })}</span>
          </div>
          <Mark state={v.clearance.outstanding ? "warn" : "done"}>
            {t("swIntelPeople.exitClearanceLine",
              { text: v.clearance.text })}</Mark>
          {v.clearance.open.length > 0 && (
            <ul className={s.list}
              aria-label={t("swIntelPeople.exitOpenItems")}>
              {v.clearance.open.map((x) => <li key={x}>{x}</li>)}
            </ul>)}
          {v.beside.warning !== null && (
            <Notice strong title={t("swIntelPeople.exitCheck")}
              label={t("swIntelPeople.exitClearanceWarning")}>
              {v.beside.warning}</Notice>)}
          <p className={s.muted}>{t("swIntelPeople.exitSettleNote")}</p>
        </Card>)}
    </Card>
  );
}

function StepCard(p: { i: Intel; v: ExitView; step: RegStep;
  write: boolean }) {
  const { i, v, step } = p;
  const { t } = useLocale();
  const id = v.record.employeeId;
  return (
    <Card variant="flat" as="section" labelledBy={`ex-step-${step.id}`}
      container>
      <div className={s.cardHead}>
        <SectionHeader level={3} id={`ex-step-${step.id}`}
          title={step.title} />
        <Mark state={dotOf(step.state)}>{t(STATE_WORD[step.state])}</Mark>
      </div>
      <p className={s.body}>{step.detail}</p>
      <p className={s.muted}>{step.basis}</p>
      {step.due !== null && <p className={s.muted}>
        {t("swIntelPeople.exitStepDue", { date: dayText(step.due) })}</p>}
      {p.write && step.state !== "not-needed" && step.state !== "done" && (
        step.id === "non-objection" ? <RefForm
          label={t("swIntelPeople.exitNonObjectionRef")}
          onSave={(ref, on) => {
            i.do({ type: "non-objection", employeeId: id, reference: ref,
              on });
            i.audit("people.non-objection-recorded", "Regulated exit",
              `HR recorded a non-objection from ${regulator()} for ${v.name}.`);
          }} /> : step.id === "notify" ? <Notify i={i} id={id} v={v} />
          : <Interview i={i} id={id} v={v} />)}
      {step.id === "notify" && v.record.notified !== null &&
        <p className={s.muted}>{t("swIntelPeople.exitProofOnFile",
          { file: v.record.notified.proofFile })}</p>}
      {step.id === "interview" && v.record.interview !== null && (
        <DownloadDoc doc={() => exitInterviewDoc(v)}
          filename={`exit-interview-${id}`} />)}
    </Card>
  );
}

function RefForm(p: { label: string; onSave(ref: string, on: string): void }) {
  const { t } = useLocale();
  const [ref, setRef] = useState("");
  const [on, setOn] = useState("");
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      p.onSave(ref, on);
    }}>
      <label className={s.field}>{p.label}
        <input className={s.input} value={ref}
          onChange={(e) => setRef(e.target.value)} /></label>
      <label className={s.field}>{t("swIntelPeople.exitLetterDate")}
        <input className={s.input} type="date" value={on}
          onChange={(e) => setOn(e.target.value)} /></label>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          {t("swIntelPeople.exitRecordIt")}</button></div>
    </form>
  );
}

function Notify(p: { i: Intel; id: string; v: ExitView }) {
  const { i, id, v } = p;
  const { t } = useLocale();
  const [ref, setRef] = useState("");
  const [on, setOn] = useState(i.today);
  const [file, setFile] = useState("");
  const [rec, setRec] = useState(v.record.noticeReceivedOn ?? "");
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      if (v.record.noticeReceivedOn === null && rec !== "") {
        i.do({ type: "notice-received", employeeId: id, on: rec });
      }
      if (ref !== "" && file !== "") {
        i.do({ type: "notified", employeeId: id, reference: ref, on,
          proofFile: file });
        i.audit("people.regulator-notified", "Regulated exit",
          `HR recorded the notice to ${regulator()} for ${v.name}.`);
      }
    }}>
      {v.record.noticeReceivedOn === null && (
        <label className={s.field}>{t("swIntelPeople.exitNoticeArrived")}
          <input className={s.input} type="date" value={rec}
            onChange={(e) => setRec(e.target.value)} /></label>)}
      <label className={s.field}>{t("swIntelPeople.exitNoticeRef")}
        <input className={s.input} value={ref}
          onChange={(e) => setRef(e.target.value)} /></label>
      <label className={s.field}>{t("swIntelPeople.exitNoticeSent")}
        <input className={s.input} type="date" value={on}
          onChange={(e) => setOn(e.target.value)} /></label>
      <label className={s.field}>{t("swIntelPeople.exitProofFile")}
        <input className={s.input} value={file}
          onChange={(e) => setFile(e.target.value)} /></label>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          {t("swIntelPeople.exitRecordIt")}</button></div>
    </form>
  );
}

function Interview(p: { i: Intel; id: string; v: ExitView }) {
  const { i, id, v } = p;
  const { t } = useLocale();
  const [held, setHeld] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const by = i.d.people.person(i.viewer.me)?.name.en ?? "HR";
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      i.do({ type: "interview", employeeId: id, record: { heldOn: held,
        heldBy: by, answers, fileName: `exit-interview-${id}.pdf` } });
      i.audit("people.exit-interview-recorded", "Regulated exit",
        `HR recorded the documented exit interview for ${v.name}.`);
    }}>
      <p className={s.muted}>{t("swIntelPeople.exitTemplateNote")}</p>
      <label className={s.field}>{t("swIntelPeople.exitHeldDay")}
        <input className={s.input} type="date" value={held}
          onChange={(e) => setHeld(e.target.value)} /></label>
      {REGULATED_INTERVIEW.map((q) => (
        <label key={q.id} className={s.field}>{q.label}
          <textarea className={`${s.input} ${s.area}`}
            value={answers[q.id] ?? ""}
            onChange={(e) => setAnswers({ ...answers,
              [q.id]: e.target.value })} /></label>))}
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}>
          {t("swIntelPeople.exitSaveRecord")}</button>
        {i.is.note !== null && <span role="alert">{i.is.note}</span>}
      </div>
    </form>
  );
}

function Access(p: { i: Intel; id: string; write: boolean }) {
  const { i, id } = p;
  const { t } = useLocale();
  const done = new Set(i.is.accessDone[id] ?? []);
  return (
    <Card as="section" labelledBy="ex-access" container>
      <SectionHeader level={2} id="ex-access"
        title={t("swIntelPeople.exitAccessHead")} />
      <p className={s.muted}>{t("swIntelPeople.exitAccessLede")}</p>
      <ul className={s.list}>
        {i.is.settings.accessSystems.map((x) => (
          <li key={x} className={s.item}>
            <div className={s.row}>
              <Mark state={done.has(x) ? "done" : "open"}>
                {done.has(x) ? t("swIntelPeople.exitSystemClosed",
                  { system: x }) : t("swIntelPeople.exitSystemOpen",
                  { system: x })}</Mark>
              {!done.has(x) && p.write && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => {
                    i.do({ type: "close-access", employeeId: id,
                      system: x });
                    i.audit("people.exit-access-closed", "Exit access",
                      `Access to ${x} was marked closed for a leaver.`);
                  }}>{t("swIntelPeople.exitMarkClosed")}</button>)}
            </div>
          </li>))}
      </ul>
    </Card>
  );
}

/** The leaver's clearance in the record's side panel. */
export function ClearanceStat(p: { id: string }) {
  const i = useIntel();
  const { t } = useLocale();
  const v = exitViewOf(i, p.id);
  return <>{v === null ? t("swIntelPeople.exitNotTracked")
    : v.clearance.text}</>;
}
