import type { Fils } from "@payroll/engine";
import { useState } from "react";
import { Explainable } from "../../components/explain";
import type { Urgency } from "../../demo/data/hiring-types";
import {
  nextRequestId,
  type HiringDraft,
  type ReasonChoice,
  type SavedDraft,
} from "../../demo/hiring-state";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import { Icon } from "../../ui/Icon";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { PageHead } from "../../ui/templates";
import tp from "../../ui/templates/templates.module.css";
import { ExtrasFields } from "../../hirepol/ExtrasFields";
import { extrasOf, formOf, rawExtras, type ExtrasForm }
  from "../../hirepol/form";
import { entryOfRole, libraryOf, type LibEntry }
  from "../../hirepol/model";
import { useWords } from "../../hirepol/words";
import { DateField } from "../DateField";
import { useActor } from "../moves/view";
import { Picker } from "../Picker";
import {
  budgetRows,
  freePositions,
  hireCost,
  requestHref,
  requestsNow,
  type HireCost,
} from "./model";
import { RequestConfirm } from "./RequestConfirm";
import {
  gradeSpan,
  keptGrade,
  missingFields,
  NOT_GRADE,
  type RequiredField,
} from "./requestGaps";
import h from "./hiring.module.css";

const lines = (s: string): string[] => s.split("\n").map((x) => x.trim())
  .filter((x) => x !== "");

const HEADS = [1, 2, 3, 4, 5];

/** The line said next to a field that is not chosen yet. */
const GAP_WORD = {
  role: "swHiring.rfMissingRole",
  grade: "swHiring.rfMissingGrade",
  reason: "swHiring.rfMissingReason",
  start: "swHiring.rfMissingStart",
} as const;

/** A saved draft, or the form's start: role, grade and reason are not
 * chosen at the start (jobKey "", grade 0, reason ""). */
type FormStart = Omit<SavedDraft, "on"> & { fromDraft: boolean };

/**
 * "Request a hire": a hiring manager, HR or the General manager asks
 * for a person. It goes to HR's queue (a task and a note on Home, no
 * email), then to the General manager for sign-off. The form is in
 * five sections; a cost summary beside it follows the grade, the
 * headcount and the start as they change, from the same engine
 * figures as the Hiring budget. "Save draft" keeps it for the person
 * who wrote it.
 */
export function RequestForm(p: { budgetId: string | null }) {
  const { data, state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const me = personFor(data, state.role);
  const manager = state.role === "manager";
  const staff = state.role === "hr" || state.role === "gm";
  const own = data.people.person(me)?.departmentId ?? "";
  const free = freePositions(budgetRows(data, state),
    requestsNow(data, state)).filter((x) => !manager ||
    x.departmentId === own);
  const allRoles = data.hiring.roles();
  const depts = data.hiring.departments();
  const asOf = data.hiring.asOf;
  const saved = state.hiringDrafts[me];
  const say = useWords();
  const { t } = useLocale();
  const pol = state.hirePol;
  const lib = libraryOf(data, pol);
  const rolesIn = (d: string) => {
    const xs = allRoles.filter((r) => r.departmentIds.includes(d));
    return xs.length > 0 ? xs : allRoles;
  };
  const [init] = useState((): FormStart => {
    if (saved !== undefined && (p.budgetId === null ||
      saved.budgetId === p.budgetId)) {
      // A position taken since the draft was saved: a new position.
      const still = free.some((x) => x.id === saved.budgetId);
      return { ...saved, budgetId: still ? saved.budgetId : null,
        fromDraft: true };
    }
    const pick0 = free.find((x) => x.id === p.budgetId) ?? null;
    const dept0 = pick0?.departmentId ?? (manager ? own : depts[0]!.id);
    const job0 = pick0?.jobKey ?? "";
    const boss0 = pick0?.ownerId ?? (manager ? me
      : data.hiring.hiringManagerFor(dept0));
    const crit0 = job0 === "" ? { mustHave: [], niceToHave: [] }
      : data.hiring.criteria(job0);
    return { fromDraft: false, budgetId: pick0?.id ?? null,
      departmentId: dept0, jobKey: job0,
      grade: pick0?.grade ?? NOT_GRADE,
      reason: "", replacesName: "", headcount: 1,
      // No start date until the manager picks one; a budgeted position's
      // own planned start is the one it comes with.
      startIso: pick0 !== null && pick0.startIso > asOf ? pick0.startIso
        : "", urgency: "normal",
      timeToFillDays: 45,
      jobDescription: job0 === "" ? ""
        : data.hiring.jobDescription(job0, dept0),
      mustHave: crit0.mustHave, niceToHave: crit0.niceToHave,
      stages: data.hiring.stages(boss0), hiringManagerId: boss0 };
  });
  const [fromDraft, setFromDraft] = useState(init.fromDraft);
  const [budgetId, setBudgetId] = useState(init.budgetId);
  const [dept, setDept] = useState(init.departmentId);
  const [jobKey, setJobKey] = useState(init.jobKey);
  const [grade, setGrade] = useState(init.grade);
  const [reason, setReason] = useState(init.reason);
  /** Set by the first press of "Send for sign-off": the missing fields
   * are said next to each field from then on. */
  const [attempted, setAttempted] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [replaces, setReplaces] = useState(init.replacesName);
  const [headcount, setHeadcount] = useState(init.headcount);
  const [start, setStart] = useState(init.startIso);
  const [urgency, setUrgency] = useState<Urgency>(init.urgency);
  const [ttf, setTtf] = useState(String(init.timeToFillDays));
  const [jd, setJd] = useState(init.jobDescription);
  const [jdOwn, setJdOwn] = useState(init.fromDraft);
  const [must, setMust] = useState(init.mustHave.join("\n"));
  const [nice, setNice] = useState(init.niceToHave.join("\n"));
  const [boss, setBoss] = useState(init.hiringManagerId);
  const [stages, setStages] = useState(init.stages);
  const [problems, setProblems] = useState<string[]>([]);
  const [ex, setEx] = useState<ExtrasForm>(() => formOf(
    saved?.extras ?? null, entryOfRole(lib, init.jobKey)));

  const role = allRoles.find((r) => r.jobKey === jobKey) ?? null;
  const band = grade === NOT_GRADE ? null : data.hiring.band(grade);
  const floor = band === null ? 0 : Number(band.min);
  const gaps = missingFields({ jobKey, grade, reason, startIso: start });
  const gapOf = (f: RequiredField): string | undefined =>
    attempted && gaps.includes(f) ? `hf-gap-${f}` : undefined;
  const gapText = (f: RequiredField) => attempted &&
    gaps.includes(f) ? <small id={`hf-gap-${f}`} className={h.gapText}>
      {t(GAP_WORD[f])}</small> : null;
  const locked = budgetId !== null;
  /** No role chosen: the text, criteria and extras from a role go too. */
  const clearTemplate = (): void => {
    if (!jdOwn) setJd("");
    setMust("");
    setNice("");
    setEx((x) => ({ ...x, templateId: "", title: "" }));
  };
  const retemplate = (k: string, d: string): void => {
    const e = entryOfRole(lib, k);
    if (!jdOwn) {
      setJd(e?.edited === true ? e.description
        : data.hiring.jobDescription(k, d));
    }
    const c = e ?? data.hiring.criteria(k);
    setMust(c.mustHave.join("\n"));
    setNice(c.niceToHave.join("\n"));
    if (e !== undefined) {
      setEx((x) => ({ ...x, templateId: e.id, title: "",
        years: String(e.yearsMin) }));
    }
  };
  /** A library entry picked: its text, criteria, years and, for a
   * position the client added, its name; the grade follows its role. */
  const pickEntry = (id: string): void => {
    const e = lib.find((x) => x.id === id);
    if (e === undefined) return;
    if (!locked) {
      setJobKey(e.jobKey);
      setGrade(keptGrade(allRoles.find((r) => r.jobKey === e.jobKey) ??
        null, grade));
    }
    setJd(e.description);
    setJdOwn(false);
    setMust(e.mustHave.join("\n"));
    setNice(e.niceToHave.join("\n"));
    setEx((x) => ({ ...x, templateId: e.id, years: String(e.yearsMin),
      title: e.kind === "role" ? "" : e.title }));
  };
  const offered = (): LibEntry[] => lib.filter((e) => locked
    ? e.jobKey === jobKey : e.kind !== "role" ||
      rolesIn(dept).some((r) => r.jobKey === e.jobKey));
  /** "" clears the role (the placeholder); the grade is kept only when
   * the new role allows it. */
  const setRole = (k: string, d = dept): void => {
    setJobKey(k);
    setGrade(keptGrade(allRoles.find((r) => r.jobKey === k) ?? null,
      grade));
    if (k === "") clearTemplate();
    else retemplate(k, d);
  };
  const setDepartment = (d: string): void => {
    setDept(d);
    const hm = data.hiring.hiringManagerFor(d);
    setBoss(hm);
    setStages(data.hiring.stages(hm));
    setRole("", d);
  };
  const choosePosition = (id: string): void => {
    const x = free.find((y) => y.id === id) ?? null;
    setBudgetId(x?.id ?? null);
    if (x === null) return;
    setDept(x.departmentId);
    setJobKey(x.jobKey);
    setGrade(x.grade);
    setBoss(x.ownerId);
    setStages(data.hiring.stages(x.ownerId));
    if (x.startIso > asOf) setStart(x.startIso);
    retemplate(x.jobKey, x.departmentId);
  };
  const soon = start !== "" && data.hiring.tooSoon(start, Number(ttf));
  /** Priced only once a role, a grade and a start date are chosen: no
   * figure before (a cost is for a start day). */
  const priced = !gaps.includes("role") && !gaps.includes("grade") &&
    !gaps.includes("start");
  const needCost = gaps.includes("role") || gaps.includes("grade")
    ? t("swHiring.rfNeedCost") : t("swHiring.rfNeedStart");
  const cost = priced ? hireCost(data, state, { grade, startIso: start,
    headcount, budgetId }) : null;

  const draftNow = (): Omit<SavedDraft, "on"> => ({ jobKey,
    departmentId: dept, budgetId, reason, replacesName: replaces.trim(),
    headcount, startIso: start, urgency, timeToFillDays: Number(ttf), grade,
    jobDescription: jd, mustHave: lines(must), niceToHave: lines(nice),
    stages: stages.filter((x) => x.name.trim() !== ""),
    hiringManagerId: boss, extras: rawExtras(ex, pol.chain, floor) });
  /** The request as HR gets it; null while a required field is open. */
  const sendable = (): HiringDraft | null => {
    if (reason === "" || gaps.length > 0) return null;
    return { ...draftNow(), reason };
  };
  /** What stops the request, as the form says it (the same checks the
   * request is held to at the desk). */
  const problemsOf = (draft: HiringDraft): string[] => {
    const x = extrasOf(ex, pol.chain, floor);
    const found = data.hiring.check({ ...draft, ...(x.ok
      ? { extras: x.extras } : {}) });
    if (!x.ok) found.push(say(`why.${x.why}`));
    if (draft.reason === "replacement" && replaces.trim() === "") {
      found.push(t("swHiring.rfProblemWho"));
    }
    if (draft.stages.length === 0) found.push(t("swHiring.rfProblemStage"));
    return found;
  };
  /** "Send for sign-off": a missing field is said; otherwise the checks
   * run and the confirmation opens. Nothing is sent from here. */
  const review = (): void => {
    setAttempted(true);
    const draft = sendable();
    if (draft === null) {
      setProblems([]);
      return;
    }
    const found = problemsOf(draft);
    setProblems(found);
    if (found.length === 0) setConfirming(true);
  };
  /** "Send request" in the confirmation: the only place it is sent. */
  const send = (): void => {
    const draft = sendable();
    const x = extrasOf(ex, pol.chain, floor);
    if (draft === null || !x.ok) return;
    const id = nextRequestId(state);
    setConfirming(false);
    dispatch({ type: "hiring-raise", draft: { ...draft, extras: x.extras },
      who: { by: actor.id, role: actor.role, on: actor.on },
      n: data.hiring.requests().length + state.hiringNew.length + 1 });
    toast.show(say(`form.sent.${pol.chain}`, { title: ex.title !== ""
      ? ex.title : role?.title ?? "" }), () => dispatch({
      type: "hiring-raise-undo", id }));
    location.hash = requestHref(id);
  };
  const [savedNow, setSavedNow] = useState(false);
  /** Said in the bar, not a toast: on phones a toast would sit on the
   * bar's own buttons. "Discard the draft" above the form undoes it. */
  const saveDraft = (): void => {
    dispatch({ type: "hiring-draft-save", by: me, draft: { ...draftNow(),
      on: actor.on } });
    setFromDraft(true);
    setSavedNow(true);
  };
  const discard = (): void => {
    dispatch({ type: "hiring-draft-clear", by: me });
    location.hash = hrefOf("people", "hiring", "requests");
  };
  const span = gradeSpan(allRoles, role);
  const grades = Array.from({ length: span.hi - span.lo + 1 },
    (_, i) => span.lo + i);
  if (grade !== NOT_GRADE && !grades.includes(grade)) grades.push(grade);

  return (
    <div className={tp.page}>
      <PageHead title={t("swHiring.gRequestHire")}
        back={{ label: t("swHiring.gReqsTitle"), href: hrefOf("people",
          "hiring", "requests") }}
        lede={(pol.chain === "hr-gm" ? t("swHiring.rfLedeHrGm") : say(
          `form.hint.${pol.chain}`)) + " " + t("swHiring.rfLedeTail")} />
      {fromDraft && saved !== undefined && (
        <p className={h.draftNote}>
          <span>{t("swHiring.rfDraftNote",
            { date: data.hiring.dateText(saved.on) })}</span>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={discard}>
            {t("swHiring.rfDiscard")}</button>
        </p>
      )}
      <div className={h.formLayout}>
        <form className={h.form} noValidate
          aria-label={t("swHiring.gRequestHire")}
          id="hire-form"
          onSubmit={(e) => {
            e.preventDefault();
            review();
          }}>
          <Card as="section" className={h.group} labelledBy="hf-g1">
            <h2 id="hf-g1" className={h.section}>
              {t("swHiring.gRole")}</h2>
            <div className={`${h.field} ${h.wide}`}>
              <span>{t("swHiring.gPosition")}</span>
              <Picker label={t("swHiring.gPosition")}
                value={budgetId ?? ""}
                onChange={choosePosition}
                options={[{ value: "", label: t("swHiring.rfNewPosition") },
                  ...free.map((x) => ({ value: x.id,
                    label: t("swHiring.rfBudgetedOpt", { title: x.title,
                      department: x.departmentText }) }))]} />
              <small>{locked ? t("swHiring.rfLocked")
                : t("swHiring.rfNotLocked")}</small>
            </div>
            <div className={h.field}>
              <span>{t("swHiring.gDepartment")}</span>
              <Picker label={t("swHiring.gDepartment")} value={dept}
                disabled={locked || manager} onChange={setDepartment}
                options={depts.map((d) => ({ value: d.id,
                  label: d.text }))} />
            </div>
            <div className={h.field}>
              <span>{t("swHiring.gRole")}</span>
              <Picker label={t("swHiring.gRole")} value={jobKey}
                disabled={locked} describedBy={gapOf("role")}
                onChange={(k) => setRole(k)}
                options={[{ value: "", label: t("swHiring.rfPickRole") },
                  ...rolesIn(dept).map((r) => ({ value: r.jobKey,
                    label: r.title }))]} />
              {gapText("role")}
            </div>
            <div className={h.field}>
              <span>{t("swHiring.gGrade")}</span>
              <Picker label={t("swHiring.gGrade")}
                value={grade === NOT_GRADE ? "" : String(grade)}
                disabled={locked} describedBy={gapOf("grade")}
                onChange={(g) => setGrade(g === "" ? NOT_GRADE : Number(g))}
                options={[{ value: "", label: t("swHiring.rfPickGrade") },
                  ...grades.map((g) => ({ value: String(g),
                    label: t("swHiring.gGradeN", { grade: g }) }))]} />
              {gapText("grade")}
              {band !== null && (
                <small>{t("swHiring.rfBandLabel")} <Money value={band.min}
                  size="sm" tween={false} /> {t("swHiring.gTo")} <Money
                  value={band.max} size="sm" tween={false} /></small>
              )}
            </div>
            <div className={h.field}>
              <span>{t("swHiring.rfHowMany")}</span>
              <Picker label={t("swHiring.rfHowMany")}
                value={String(headcount)}
                onChange={(n) => setHeadcount(Number(n))}
                options={HEADS.map((n) => ({ value: String(n),
                  label: t("swHiring.gPeople", { count: n }) }))} />
            </div>
            <div className={h.field}>
              <span>{t("swHiring.gReason")}</span>
              <Picker label={t("swHiring.gReason")} value={reason}
                describedBy={gapOf("reason")}
                onChange={(v) => setReason(v as ReasonChoice)}
                options={[{ value: "", label: t("swHiring.rfPickReason") },
                  { value: "new", label: t("swHiring.gNewRole") },
                  { value: "replacement",
                    label: t("swHiring.gReplaces") }]} />
              {gapText("reason")}
            </div>
            {reason === "replacement" && (
              <label className={h.field}>
                <span>{t("swHiring.rfWhoReplaces")}</span>
                <input value={replaces}
                  onChange={(e) => setReplaces(e.target.value)} />
              </label>
            )}
          </Card>

          <ExtrasFields f={ex} lib={offered()} onChange={setEx}
            onTemplate={pickEntry} />

          <Card as="section" className={h.group} labelledBy="hf-g2">
            <h2 id="hf-g2" className={h.section}>
              {t("swHiring.rfSecTiming")}</h2>
            <div className={h.field}>
              <span>{t("swHiring.rfTargetStart")}</span>
              <DateField label={t("swHiring.rfTargetStart")}
                value={start}
                min={data.hiring.addDays(asOf, 1)}
                max={data.hiring.lastStart} today={asOf}
                onChange={setStart}
                describedBy={[ "hf-start", gapOf("start") ?? "" ]
                  .filter((x) => x !== "").join(" ")} />
              <small id="hf-start">{t("swHiring.rfStartHint",
                { date: data.hiring.dateText(asOf) })}</small>
              {gapText("start")}
            </div>
            <label className={h.field}>
              <span>{t("swHiring.gDaysToFind")}</span>
              <input type="number" inputMode="numeric" min={14} max={120}
                value={ttf} onChange={(e) => setTtf(e.target.value)} />
              <small>{soon ? t("swHiring.rfSoon")
                : t("swHiring.rfNotSoon")}</small>
            </label>
            <div className={h.field}>
              <span>{t("swHiring.gUrgency")}</span>
              <Picker label={t("swHiring.gUrgency")} value={urgency}
                onChange={(u) => setUrgency(u as Urgency)}
                options={(["normal", "high", "urgent"] as const).map((u) =>
                  ({ value: u, label: data.hiring.urgencyText[u] }))} />
            </div>
          </Card>

          <Card as="section" className={h.group} labelledBy="hf-g3">
            <h2 id="hf-g3" className={h.section}>
              {t("swHiring.gJobDescription")}</h2>
            <div className={`${h.field} ${h.wide}`}>
              <textarea value={jd} rows={12} aria-labelledby="hf-g3"
                aria-describedby="hf-jd" onChange={(e) => {
                  setJd(e.target.value);
                  setJdOwn(true);
                }} />
              <small id="hf-jd">{t("swHiring.rfJdHint")}</small>
            </div>
            <div className={`${h.actions} ${h.wide}`}>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={!jdOwn}
                onClick={() => {
                  const e = entryOfRole(lib, jobKey);
                  setJd(e?.edited === true ? e.description
                    : data.hiring.jobDescription(jobKey, dept));
                  setJdOwn(false);
                }}>
                <Icon name="undo" size={16} />
                {t("swHiring.rfUseTemplate")}</button>
            </div>
          </Card>

          <Card as="section" className={h.group} labelledBy="hf-g4">
            <h2 id="hf-g4" className={h.section}>
              {t("swHiring.gCriteria")}</h2>
            <label className={h.field}>
              <span>{t("swHiring.gMust")}</span>
              <textarea value={must}
                onChange={(e) => setMust(e.target.value)} />
              <small>{t("swHiring.rfOnePerLine")}</small>
            </label>
            <label className={h.field}>
              <span>{t("swHiring.gNice")}</span>
              <textarea value={nice}
                onChange={(e) => setNice(e.target.value)} />
              <small>{t("swHiring.rfOnePerLine")}</small>
            </label>
          </Card>

          <Card as="section" className={h.group} labelledBy="hf-g5">
            <h2 id="hf-g5" className={h.section}>
              {t("swHiring.gStages")}</h2>
            <ol className={`${h.stages} ${h.wide}`}>
              {stages.map((x, i) => (
                <li key={i} className={h.stage}>
                  <span className={h.stageNo} aria-hidden="true">
                    {i + 1}</span>
                  <label className={h.stageField}>
                    <span className="visually-hidden">
                      {t("swHiring.rfStageN", { n: i + 1 })}</span>
                    <input value={x.name} onChange={(e) =>
                      setStages(stages.map((y, j) => j === i
                        ? { ...y, name: e.target.value } : y))} />
                    <small>{t("swHiring.rfPanel", { names: x.panel
                      .map((q) => q.name).join(", ") })}</small>
                  </label>
                  <button type="button" className={h.remove}
                    disabled={stages.length === 1}
                    aria-label={t("swHiring.rfRemoveStage",
                      { n: i + 1 })}
                    onClick={() =>
                      setStages(stages.filter((_, j) => j !== i))}>
                    <Icon name="x" size={16} /></button>
                </li>
              ))}
            </ol>
            <div className={`${h.actions} ${h.wide}`}>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => setStages([...stages, {
                  name: t("swHiring.rfAnotherRound"),
                  panel: data.hiring.stages(boss)[1]!.panel }])}>
                {t("swHiring.rfAddStage")}</button>
            </div>
          </Card>

          {problems.length > 0 && (
            <p className={h.problems} role="alert">{problems.join(" ")}</p>
          )}
        </form>
        <CostSummary cost={cost} title={role?.title ?? ""} staff={staff}
          locked={locked} needCost={needCost} />
      </div>
      <div className={h.bar} role="group" aria-label={t("swHiring.rfActions")}>
        <p className={h.barText}>
          {cost !== null && (
            <span className={h.barCost}>{t("swHiring.gFirstYearCost")}{" "}
              <Money value={cost.firstYear} size="sm" />
              {cost.leftAfter < 0n && (staff || locked) && (
                <strong>{t("swHiring.rfBarOver")}</strong>)}</span>)}
          <span className={h.barHint} data-saved={savedNow}
            role="status">{savedNow ? t("swHiring.rfDraftSaved")
              : say(`form.hint.${pol.chain}`)}
          </span>
        </p>
        <div className={h.barActions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={saveDraft}>
            {t("swHiring.rfSaveDraft")}</button>
          <button type="submit" form="hire-form"
            aria-disabled={gaps.length > 0}
            className={`${b.btn} ${b.primary}`}>
            {t("swHiring.rfSendSign")}</button>
        </div>
      </div>
      {cost !== null && reason !== "" && (
        <RequestConfirm open={confirming} title={role?.title ?? ""}
          grade={grade} people={cost.headcount} reason={reason}
          start={cost.cost.startText} firstYear={cost.firstYear}
          onBack={() => setConfirming(false)} onSend={send} />
      )}
    </div>
  );
}

/**
 * The live cost: one person's month, everyone's first year and the
 * budget it is measured against, each with its working. Over budget
 * is said in words, never by colour alone. A manager sees the cost of
 * their own request, not the company's budget.
 */
function CostSummary(p: { cost: HireCost | null; title: string;
  staff: boolean; locked: boolean; needCost: string }) {
  const { data } = useDemo();
  const { t } = useLocale();
  if (p.cost === null) {
    return (
      <aside className={h.summary} aria-labelledby="hf-sum">
        <h2 id="hf-sum" className={h.summaryTitle}>
          {t("swHiring.rfSumTitle")}</h2>
        <p className={h.summaryLede} role="status">{p.needCost}</p>
        <p className={h.quiet}>{p.locked ? t("swHiring.rfCostedLocked")
          : t("swHiring.rfCostedFree")}</p>
      </aside>
    );
  }
  const c = p.cost;
  const ex = data.hiring.explain;
  const over = c.leftAfter < 0n;
  const showLeft = p.staff || c.position !== null;
  const leftLabel = c.position !== null ? t("swHiring.rfLeftPos")
    : t("swHiring.gLeftUnspent");
  const gap = <Money value={(over ? -c.leftAfter : c.leftAfter) as Fils}
    size="sm" tween={false} />;
  const around = (msg: string) => {
    const [pre = "", post = ""] = msg.split("{gap}");
    return <>{pre}{gap}{post}</>;
  };
  const verdict = c.position !== null
    ? over ? around(t("swHiring.rfVerdictOver"))
      : around(t("swHiring.rfVerdictWithin"))
    : !p.staff ? t("swHiring.rfVerdictNewPos")
      : over ? around(t("swHiring.rfVerdictMore"))
        : around(t("swHiring.rfVerdictLess"));
  return (
    <aside className={h.summary} aria-labelledby="hf-sum">
      <Card pad="md" className={h.summaryCard}>
      <h2 id="hf-sum" className={h.summaryTitle}>
        {t("swHiring.rfSumTitle")}</h2>
      <p className={h.summaryLede}>{t("swHiring.rfSumLede", {
        title: p.title, grade: c.cost.grade, start: c.cost.startText,
        people: t("swHiring.gPeople", { count: c.headcount }) })}</p>
      <dl className={h.summaryFigures}>
        <div>
          <dt>{t("swHiring.rfSumMonth")}</dt>
          <dd><Explainable explanation={ex.monthly(`ask:${p.title}`,
            p.title, c.cost)}>
            <Money value={c.cost.monthly} size="sm" />
          </Explainable></dd>
        </div>
        <div>
          <dt>{t("swHiring.gFirstYearCost")}</dt>
          <dd><Explainable explanation={ex.hire(`ask:${p.title}`, p.title,
            c.cost, c.headcount)}>
            <Money value={c.firstYear} size="md" />
          </Explainable></dd>
        </div>
        {showLeft && (
          <div>
            <dt>{leftLabel}</dt>
            <dd><Money value={c.leftNow} size="sm" /></dd>
          </div>
        )}
        {showLeft && (
          <div>
            <dt>{c.position !== null ? t("swHiring.gLeftAfter")
              : t("swHiring.gUnspentLess")}</dt>
            <dd><Explainable explanation={ex.after(`ask:${p.title}`,
              p.title, { leftLabel, leftNow: c.leftNow,
                lessLabel: t("swHiring.gFirstYearCost"),
                less: c.firstYear,
        ...(c.position === null ? { heading: t("swHiring.gUnspentLess"),
          result: t("swHiring.gUnspentLess") } : {}) })}>
              <Money value={c.leftAfter} size="sm" />
            </Explainable></dd>
          </div>
        )}
      </dl>
      <p className={h.verdict} data-over={over && showLeft}
        role="status">
        {over && showLeft && <Icon name="alert" size={16} />}
        <span>{verdict}</span>
      </p>
      <p className={h.quiet}>{p.locked ? t("swHiring.rfCostedLocked")
        : t("swHiring.rfCostedFree")}
      </p>
      </Card>
    </aside>
  );
}
