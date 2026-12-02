import { Terms } from "../../hirepol/Terms";
import type { Fils } from "@payroll/engine";
import { useRef, useState, type ReactNode } from "react";
import { Explainable } from "../../components/explain";
import type {
  MilestoneState,
  RequestStatus,
} from "../../demo/data/hiring-types";
import { chainOfExtras } from "../../hirepol/model";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey, T } from "../../i18n/t";
import { personFor } from "../../demo/time-off";
import { Outside } from "../../shell/Outside";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { useListFlip } from "../../ui/templates/listEnter";
import m from "../../ui/templates/motion.module.css";
import { useToast } from "../../ui/Toast";
import {
  KeyValues,
  MoreMenu,
  RecordTabs,
  Sheet,
  type RecordStat,
  type StatusTone,
} from "../../ui/templates";
import { Dot } from "../moves/Dot";
import { reqNow, STAGE_WORD, useActor, type Tone } from "../moves/view";
import {
  actsFor,
  financeHolds,
  budgetRows,
  canSeeRequest,
  candidatesOf,
  hireCost,
  requestsNow,
  timelineOf,
  trackOf,
  undoable,
  type Act,
  type RequestNow,
} from "./model";
import h from "./hiring.module.css";

const PILL: Record<RequestStatus, StatusTone> = { "with-hr": "warn",
  changes: "warn", "with-gm": "warn", open: "ok", "on-hold": "neutral",
  declined: "neutral", withdrawn: "neutral", filled: "done" };

const NEXT: Record<RequestStatus, MessageKey> = {
  "with-hr": "swHiring.rrNextWithHr",
  changes: "swHiring.rrNextChanges",
  "with-gm": "swHiring.rrNextWithGm",
  open: "swHiring.rrNextOpen",
  "on-hold": "swHiring.rrNextOnHold",
  declined: "swHiring.rrNextDeclined",
  withdrawn: "swHiring.rrNextWithdrawn",
  filled: "swHiring.rrNextFilled",
};

const MILE_TONE: Record<MilestoneState, Tone> = { done: "neutral",
  due: "neutral", overdue: "neutral", waiting: "neutral" };
const MILE_WORD: Record<MilestoneState, MessageKey> = {
  done: "swHiring.gDone", due: "swHiring.rrMileDue",
  overdue: "swHiring.gOverdue", waiting: "swHiring.rrMileNotStarted" };

/** One hiring request: details, thread, timeline and its decisions. */
export function RequestRecord(p: { id: string }) {
  const { data, state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const { t } = useLocale();
  const me = personFor(data, state.role);
  const [asking, setAsking] = useState<Act | null>(null);
  const [note, setNote] = useState("");
  const [noteProblem, setNoteProblem] = useState("");
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const r = requestsNow(data, state).find((x) => x.id === p.id);
  if (r === undefined) return <Outside missing />;
  if (!canSeeRequest(data, state, r)) return <Outside />;
  const req = data.moves.requisitions().find((x) =>
    x.id === r.requisitionId);
  const held = financeHolds(r, state.hirePol);
  /** The one-step chain: HR alone signs it off, so no second step. */
  const nextKey = r.status === "with-hr" &&
    chainOfExtras(r.extras) === "hr-only"
    ? "swHiring.rrNextWithHrAlone" : NEXT[r.status];
  const acts = actsFor(r, state.role, me, held);
  const last = undoable(r, me);
  const staff = state.role === "hr" || state.role === "gm";

  /** One undo path: the step and, with it, the requisition. */
  const undoStep = (id: string): void =>
    dispatch({ type: "hiring-step-undo", id });
  const take = (a: Act, why: string): void => {
    const id = `hstep-${state.nextHiring}`;
    const key = req === undefined ? "" : `req:${req.id}`;
    dispatch({ type: "hiring-step", step: { requestId: r.id, to: a.to,
      from: r.status, note: why, by: actor.id, role: actor.role,
      on: actor.on, req: req !== undefined && (a.to === "open" ||
        a.to === "on-hold") ? { key, before: state.moveSteps[key] ?? null,
        set: { value: a.to, from: reqNow(req, state), by: actor.id,
          role: actor.role, on: actor.on } } : null } });
    toast.show(`${r.title}: ${a.id === "resume"
      ? t("swHiring.rrResumed") : a.label.toLowerCase()}`,
    () => undoStep(id));
  };
  const start = (a: Act): void => {
    if (a.note === "none") take(a, "");
    else {
      setNote("");
      setNoteProblem("");
      setAsking(a);
    }
  };
  const send = (): void => {
    const text = message.trim();
    if (text === "") return;
    const id = `hmsg-${state.nextHiring}`;
    dispatch({ type: "hiring-message", message: { requestId: r.id, text,
      by: actor.id, role: actor.role, on: actor.on } });
    setMessage("");
    toast.show(t("swHiring.rrMsgSent"), () =>
      dispatch({ type: "hiring-message-undo", id }));
  };
  const canEdit = (state.role === "hr" && ["with-hr", "with-gm"]
    .includes(r.status)) || (r.status === "changes" &&
    r.raisedById === me);
  const primary = acts.find((a) => a.primary);
  const others = acts.filter((a) => !a.primary);
  const band = data.hiring.band(r.grade);
  const timeline = timelineOf(data, state, r);
  const left = data.hiring.daysLeft(r.signedOffIso, r.timeToFillDays);
  const messages = r.events.filter((e) => e.to === null).length;
  const actions = (
    <div className={h.actions}>
      {last !== null ? (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => undoStep(last.id)}>
            {t("swHiring.gUndo")}</button>
      ) : primary !== undefined && (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => start(primary)}>{primary.label}</button>
      )}
      {last === null && others.slice(0, 1).map((a) => (
        <button key={a.id} type="button"
          className={`${b.btn} ${b.secondary}`}
          onClick={() => start(a)}>{a.label}</button>
      ))}
      {canEdit && others.length <= 1 && (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => setEditing(true)}>
            {t("swHiring.gEdit")}</button>
      )}
      {last === null && others.length > 1 && (
        <MoreMenu label={t("swHiring.rrMore")} items={[
          ...others.slice(1).map((a) => ({ label: a.label,
            onSelect: () => start(a) })),
          ...(canEdit ? [{ label: t("swHiring.rrEditRequest"),
            onSelect: () => setEditing(true) }] : [])]} />
      )}
    </div>
  );
  const deciding = staff && ["with-hr", "changes", "with-gm", "on-hold"]
    .includes(r.status);
  const stats: RecordStat[] = deciding ? costStats(data, state, r, t)
    : [{ label: t("swHiring.rrStatPeople"), value: String(r.headcount) },
      { label: t("swHiring.rrStatTargetStart"), value: r.start.display },
      { label: t("swHiring.rrStatTimeToFill"), value: timeline.find((m) =>
        m.key === "offer")?.state === "done" ? t("swHiring.rrOfferMade")
        : left === null ? t("swHiring.rrDays", { n: r.timeToFillDays })
          : left < 0 ? t("swHiring.gPast", { n: -left })
            : t("swHiring.rrDaysLeft", { n: left }) }];
  return (
    <>
      <RecordTabs title={r.title}
        lede={t("swHiring.rrLede", { number: r.number,
          department: r.departmentText, name: r.raisedByName,
          date: r.raisedOn.display })}
        back={{ label: t("swHiring.gReqsTitle"), href: hrefOf("people",
          "hiring", "requests") }}
        status={{ word: data.hiring.statusText[r.status],
          tone: PILL[r.status] }}
        stats={stats}
        next={held ? t("swHiring.rrNextHeld",
          { words: headWords(data, state, r, t) })
          : deciding ? `${t(nextKey)} ${headWords(data, state, r, t)}`
            : t(nextKey)}
        actions={actions}
        tabs={[
          { id: "summary", label: t("swHiring.rrTabSummary"), render: () => (
            <Summary r={r} band={band} staff={staff} />) },
          { id: "terms", label: t("swHiring.rrTabPackage"), render: () => (
            <Terms r={r} />) },
          { id: "thread", label: t("swHiring.rrTabMessages",
            { n: messages }), render: () => (
            <Card pad="md"><div className={h.stack}>
              <Flip keys={r.events.map((e) => e.id)}>
              <ol className={h.rows} aria-label={t("swHiring.rrMsgsAria")}>
                {r.events.map((e) => (
                  <li key={e.id} data-key={e.id} className={h.message}>
                    <span className={h.who}>{`${e.name}, ${e.title}, ` +
                      e.on.display}</span>
                    <span>{e.to === null ? e.text : <Dot
                      tone="neutral">{e.text}</Dot>}</span>
                    {e.to === null && e.byId === me &&
                      state.hiringMessages.some((m) => m.id === e.id) && (
                      <span>
                        <button type="button"
                          className={`${b.btn} ${b.quiet}`}
                          onClick={() => dispatch({
                            type: "hiring-message-undo", id: e.id })}>
                          {t("swHiring.rrTakeBack")}</button>
                      </span>
                    )}
                  </li>
                ))}
              </ol>
              </Flip>
              <form className={h.compose} onSubmit={(e) => {
                e.preventDefault();
                send();
              }}>
                <label className={h.field}>
                  <span>{t("swHiring.rrWrite")}</span>
                  <textarea value={message} rows={3}
                    onChange={(e) => setMessage(e.target.value)} />
                  <small>{t("swHiring.rrWriteHint")}</small>
                </label>
                <div className={h.actions}>
                  <button type="submit" className={`${b.btn} ${b.secondary}`}
                    disabled={message.trim() === ""}>
                    {t("swHiring.gSend")}</button>
                </div>
              </form>
            </div></Card>
          ) },
          { id: "jd", label: t("swHiring.gJobDescription"), render: () => (
            <Card pad="md"><p className={h.plain}>{r.jobDescription}</p>
            </Card>) },
          { id: "criteria", label: t("swHiring.gCriteria"), render: () => (
            <Card pad="md"><div className={h.stack}>
              <h3>{t("swHiring.gMust")}</h3>
              <ul className={h.list}>{r.mustHave.map((x) =>
                <li key={x}>{x}</li>)}</ul>
              <h3>{t("swHiring.gNice")}</h3>
              {r.niceToHave.length === 0 ? <p className={h.quiet}>
                {t("swHiring.rrNoneListed")}</p>
                : <ul className={h.list}>{r.niceToHave.map((x) =>
                  <li key={x}>{x}</li>)}</ul>}
              <h3>{t("swHiring.gStages")}</h3>
              <ol className={h.list}>{r.stages.map((x) => (
                <li key={x.name}>{`${x.name}: ` +
                  x.panel.map((q) => q.name).join(", ")}</li>))}</ol>
            </div>
            </Card>
          ) },
          { id: "timeline", label: t("swHiring.gTimeline"), render: () => (
            <Card pad="md"><div className={h.stack}>
              <Track r={r} />
              <ol className={h.rows} aria-label={t("swHiring.gTimeline")}>
                {timeline.map((m, i) => (
                  <li key={m.key} className={h.row}>
                    <span className={h.rowHead}>
                      <span className={h.mileNo} data-state={m.state}
                        aria-hidden="true">{i + 1}</span>{m.label}</span>
                    <span>{m.state === "done" && m.due !== null
                      ? t("swHiring.rrTargetWas", { date: m.due.display })
                      : m.text}</span>
                    <span className={h.rowEnd} data-state={m.state}>
                      <Dot tone={MILE_TONE[m.state]}>
                      {t(MILE_WORD[m.state])}</Dot></span>
                  </li>
                ))}
              </ol>
              <p className={h.quiet}>{data.hiring.requestBasis}</p>
            </div></Card>
          ) },
          ...(req === undefined ? [] : [{ id: "candidates",
            label: t("swHiring.gCandidates"), render: () => (
              <Candidates r={r} />) }]),
        ]} />
      <Sheet open={asking !== null} title={asking?.label ?? ""}
        onClose={() => setAsking(null)}>
        {asking !== null && (
          <form className={h.stack} onSubmit={(e) => {
            e.preventDefault();
            if (asking.note === "required" && note.trim() === "") {
              setNoteProblem(t("swHiring.rrNoteProblem"));
              return;
            }
            take(asking, note.trim());
            setAsking(null);
          }}>
            <label className={h.field}>
              <span>{asking.note === "required" ? t("swHiring.rrWhatWhy")
                : t("swHiring.rrNoteOptional")}</span>
              <textarea value={note} onChange={(e) =>
                setNote(e.target.value)} />
              <small>{t("swHiring.rrNoteHint")}</small>
            </label>
            {noteProblem !== "" && <p className={h.problems}
              role="alert">{noteProblem}</p>}
            <div className={h.actions}>
              <button type="submit" className={`${b.btn} ${b.primary}`}>
                {asking.label}</button>
            </div>
          </form>
        )}
      </Sheet>
      {editing && <EditSheet r={r} onClose={() => setEditing(false)} />}
    </>
  );
}

/** "1 person from 18 Jan 2027": the figures' basis, in words. */
function headWords(d: ReturnType<typeof useDemo>["data"],
  s: ReturnType<typeof useDemo>["state"], r: RequestNow, t: T): string {
  const c = hireCost(d, s, r);
  const basis = t("swHiring.rrCosted", { people: t("swHiring.gPeople",
    { count: r.headcount }), start: r.start.display, grade: r.grade });
  if (c.leftAfter >= 0n) return basis;
  return `${basis} ${c.position !== null ? t("swHiring.rrOverPos")
    : t("swHiring.rrOverNew")}`;
}

/**
 * The decision figures, for HR and the General manager while the
 * request is undecided: the first-year cost, the budget it is measured
 * against, and what is left after it, each with its working. A
 * budgeted position counts against its own budget; a new position is
 * set beside what is left unspent across the budget today.
 */
function costStats(d: ReturnType<typeof useDemo>["data"],
  s: ReturnType<typeof useDemo>["state"], r: RequestNow,
  t: T): RecordStat[] {
  const c = hireCost(d, s, r);
  const ex = d.hiring.explain;
  const rows = budgetRows(d, s);
  const leftLabel = c.position !== null ? t("swHiring.rrBudgetLeft")
    : t("swHiring.gLeftUnspent");
  return [
    { label: t("swHiring.gFirstYearCost"), value: (
      <Explainable explanation={ex.hire(r.id, r.title, c.cost,
        c.headcount)}>
        <Money value={c.firstYear} tween={false} />
      </Explainable>) },
    { label: leftLabel, value: (
      <Explainable explanation={c.position !== null
        ? ex.left(c.position.id, c.position.title, {
          firstYear: c.position.cost.firstYear,
          committed: c.position.committed, offered: c.position.offered })
        : ex.total(leftLabel, rows.map((x) => ({
          title: `${x.title}, ${x.departmentText}`, value: x.left })))}>
        <Money value={c.leftNow} tween={false} />
      </Explainable>) },
    { label: c.position !== null ? t("swHiring.gLeftAfter")
      : t("swHiring.gUnspentLess"), value: (
      <Explainable explanation={ex.after(r.id, r.title, { leftLabel,
        leftNow: c.leftNow, lessLabel: t("swHiring.gFirstYearCost"),
        less: c.firstYear })}>
        <Money value={c.leftAfter} tween={false} />
      </Explainable>) }];
}

/**
 * The milestone track: the targets placed by date from the sign-off to
 * the start, today as a marker on the same scale, and a sentence that
 * says whether hiring is on plan or which target is late.
 */
function Track(p: { r: RequestNow }) {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const ms = timelineOf(data, state, p.r);
  const tk = trackOf(data, p.r, ms);
  const first = tk.late[0];
  const words = p.r.signedOffIso === null
    ? t("swHiring.rrTrackNone")
    : first !== undefined ? t("swHiring.rrTrackBehind", {
      label: first.label.toLowerCase(), text: first.text }) +
      (tk.late.length > 1 ? " " + t("swHiring.rrTrackMore",
        { count: tk.late.length - 1 }) : "")
      : ms.every((m) => m.state === "done") ? t("swHiring.rrTrackMet")
        : t("swHiring.rrTrackOnPlan");
  const placed = tk.points.filter((x) => x.at !== null);
  return (
    <Card pad="md" informational className={h.track}>
      <p className={h.trackWords} data-late={first !== undefined}>
        {words}</p>
      {placed.length > 0 && (
        <div className={h.trackLine} role="img"
          aria-label={t("swHiring.rrTrackAria",
            { today: tk.todayText })}>
          <span className={h.trackRail} />
          {placed.map((x, i) => (
            <span key={x.key} className={h.trackDot} data-state={x.state}
              style={{ insetInlineStart: `${(x.at ?? 0) * 100}%` }}
              title={`${x.label}, ${x.dueText}`}>{i + 1}</span>
          ))}
          {tk.today !== null && (
            <span className={h.trackToday} data-end={tk.today > 0.75}
              style={{ insetInlineStart: `${tk.today * 100}%` }}>
              <span>{t("swHiring.rrToday")}</span></span>
          )}
        </div>
      )}
      {placed.length > 0 && (
        <div className={h.trackEnds} aria-hidden="true">
          <span>{t("swHiring.rrSignedOffOn", { date: data.hiring
            .dateText(p.r.signedOffIso ?? "") })}</span>
          <span>{t("swHiring.rrStartsOn",
            { date: p.r.start.display })}</span>
        </div>
      )}
    </Card>
  );
}

/** The shared list motion on a thread: a message slides in, one taken
 * back fades where it stood (listEnter.ts). */
function Flip(p: { keys: string[]; children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  useListFlip(host, p.keys);
  return <div className={m.host} ref={host}>{p.children}</div>;
}

function Summary(p: { r: RequestNow; band: { min: Fils; max: Fils };
  staff: boolean }) {
  const { data } = useDemo();
  const { t } = useLocale();
  const r = p.r;
  return (
    <Card pad="md">
    <KeyValues items={[
      { label: t("swHiring.gHiringManager"), value: r.hiringManagerName },
      { label: t("swHiring.gReason"), value: r.reason === "replacement"
        ? t("swHiring.rrReplaces", { name: r.replacesName ??
          t("swHiring.rrSomeoneLeft") })
        : t("swHiring.gNewRole") },
      { label: t("swHiring.gUrgency"),
        value: data.hiring.urgencyText[r.urgency] },
      { label: t("swHiring.gDaysToFind"), value:
        t("swHiring.rrDaysFromSign", { n: r.timeToFillDays }) },
      { label: t("swHiring.gGrade"),
        value: t("swHiring.gGradeN", { grade: r.grade }) },
      { label: t("swHiring.gBasicBand"), value: <><Money
        value={p.band.min} size="sm" tween={false} />{" "}
        {t("swHiring.gTo")}{" "}<Money value={p.band.max}
        size="sm" tween={false} /></> },
      { label: t("swHiring.gPosition"), value: r.budgetId === null
        ? t("swHiring.rrNewPosBudget")
        : p.staff ? <a className={h.link} href={hrefOf("people", "hiring",
          "budget", r.budgetId)}>{t("swHiring.rrBudgetedPos")}</a>
          : t("swHiring.rrABudgetedPos") },
    ]} />
    </Card>
  );
}

function Candidates(p: { r: RequestNow }) {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const xs = candidatesOf(data, state, p.r);
  const staff = state.role === "hr" || state.role === "gm";
  if (xs.length === 0) {
    return (
      <Card pad="md"><p className={h.quiet}>{t("swHiring.rrNobody")}</p>
      </Card>
    );
  }
  return (
    <Card pad="md"><div className={h.stack}>
      <ul className={h.rows} aria-label={t("swHiring.gCandidates")}>
        {xs.map((c) => (
          <li key={c.id} className={h.row}>
            <span className={h.rowHead}>{c.name}</span>
            <span>{t("swHiring.rrApplied", { source: c.source,
              date: c.appliedOn.display })}</span>
            <span className={h.rowEnd}><Dot tone="neutral">
              {STAGE_WORD[c.now]}</Dot></span>
          </li>
        ))}
      </ul>
      {staff && (
        <a className={h.link} href={hrefOf("people", "moves", "board")}>
          {t("swHiring.rrOpenBoard")}</a>
      )}
    </div></Card>
  );
}

/** HR's review (or the raiser's update): the text and the plan. */
function EditSheet(p: { r: RequestNow; onClose(): void }) {
  const { data, state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const r = p.r;
  const { t } = useLocale();
  const role = data.hiring.roles().find((x) => x.jobKey === r.jobKey);
  const [jd, setJd] = useState(r.jobDescription);
  const [must, setMust] = useState(r.mustHave.join("\n"));
  const [nice, setNice] = useState(r.niceToHave.join("\n"));
  const [grade, setGrade] = useState(r.grade);
  const [ttf, setTtf] = useState(String(r.timeToFillDays));
  const [problem, setProblem] = useState("");
  const lo = Math.min(role?.gradeMin ?? r.grade, r.grade);
  const hi = Math.max(role?.gradeMax ?? r.grade, r.grade);
  const split = (s: string) => s.split("\n").map((x) => x.trim())
    .filter((x) => x !== "");
  return (
    <Sheet open title={t("swHiring.rrEditRequest")} onClose={p.onClose}>
      <form className={h.stack} onSubmit={(e) => {
        e.preventDefault();
        const found = data.hiring.check({ jobKey: r.jobKey,
          departmentId: r.departmentId, headcount: r.headcount,
          startIso: r.startIso, timeToFillDays: Number(ttf), grade,
          jobDescription: jd, mustHave: split(must) });
        if (found.length > 0) {
          setProblem(found.join(" "));
          return;
        }
        const id = `hedit-${state.nextHiring}`;
        dispatch({ type: "hiring-edit", edit: { requestId: r.id,
          jobDescription: jd, mustHave: split(must),
          niceToHave: split(nice), grade, timeToFillDays: Number(ttf),
          by: actor.id, role: actor.role, on: actor.on } });
        toast.show(t("swHiring.rrToastEdited", { title: r.title }), () =>
          dispatch({ type: "hiring-edit-undo", id }));
        p.onClose();
      }}>
        <label className={h.field}>
          <span>{t("swHiring.gJobDescription")}</span>
          <textarea value={jd} rows={10}
            onChange={(e) => setJd(e.target.value)} />
        </label>
        <label className={h.field}>
          <span>{t("swHiring.rrMustLines")}</span>
          <textarea value={must} onChange={(e) => setMust(e.target.value)} />
        </label>
        <label className={h.field}>
          <span>{t("swHiring.rrNiceLines")}</span>
          <textarea value={nice} onChange={(e) => setNice(e.target.value)} />
        </label>
        <label className={h.field}>
          <span>{t("swHiring.gGrade")}</span>
          <select value={grade} onChange={(e) =>
            setGrade(Number(e.target.value))}>
            {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((g) => (
              <option key={g} value={g}>{t("swHiring.gGradeN",
                { grade: g })}</option>))}
          </select>
        </label>
        <label className={h.field}>
          <span>{t("swHiring.gDaysToFind")}</span>
          <input type="number" inputMode="numeric" value={ttf} min={14}
            max={120} onChange={(e) => setTtf(e.target.value)} />
        </label>
        {problem !== "" && <p className={h.problems} role="alert">
          {problem}</p>}
        <div className={h.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {t("swHiring.gSave")}</button>
        </div>
      </form>
    </Sheet>
  );
}
