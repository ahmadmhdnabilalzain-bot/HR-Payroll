import { useState, type ReactNode } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { MessageButton } from "../../messages/MessageButton";
import { DownloadPdf } from "../../pdf";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { RecordTabs, Sheet } from "../../ui/templates";
import { Outside, growthHref, shortDay } from "../team/common";
import { FeedbackLine } from "../../review360/FeedbackLine";
import { viewerOf, visibilityFor } from "./access";
import { ManagerPanel, SuggestCard } from "./ManagerPanel";
import { reviewById, reviewViews, STATUS_WORD, today } from "./model";
import { ratingWords } from "./pieces";
import { summaryDoc } from "./pdf";
import { flagsOf } from "./progress";
import { nextText, historyOf, ownerOf, reminderFor, freshId } from "./record";
import { Acknowledge, ResultCard } from "./Result";
import { SelfForm, SelfSummary } from "./SelfForm";
import { TrendChart } from "./TrendChart";
import s from "./appraisal.module.css";

const FLAG_WORD = { "manager-harsh": "The manager's ratings run lower " +
  "than everyone else's", "manager-soft": "The manager's ratings run " +
  "higher than everyone else's", "no-comment": "No comment",
  "against-kpi": "Against the KPIs" } as const;

/** Where "back" goes for this viewer. */
function backFor(role: string, cycleId: string): { label: string;
  href: string } {
  if (role === "hr" || role === "gm") {
    return { label: "Reviews", href: growthHref("appraisals", cycleId,
      "reviews") };
  }
  return role === "manager" ? { label: "Team reviews",
    href: hrefOf("me", "team-reviews") }
    : { label: "My appraisal", href: hrefOf("me", "appraisal") };
}

/**
 * One appraisal as a record page: what it is waiting for, who owns the
 * step and since when, the next steps (remind, escalate, message, add a
 * note), the history from the audit trail beside it. What shows is
 * decided by access.ts: the person, their manager chain, HR and the
 * General manager only.
 */
export function Review(p: { id: string }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState("");
  const r = reviewById(data, state, p.id);
  if (r === undefined) return <Outside />;
  const v = viewerOf(data, state.role);
  const vis = visibilityFor(data, v, r.employeeId, r.cycle.stage);
  if (!vis.open) return <Outside />;
  const day = today(data);
  const owner = ownerOf(data, state, r);
  const ownerName = owner.id === null ? "Nobody"
    : data.people.person(owner.id)?.name.en ?? "";
  const mine = vis.relation === "self";
  const may = !mine && owner.id !== null && owner.id !== v.personId;
  const escName = owner.escalateTo === null ? ""
    : data.people.person(owner.escalateTo)?.name.en ?? "";
  const canEditMgr = !mine && (r.managerId === v.personId ||
    (r.managerId === null && state.role === "hr"));
  const flags = vis.moves && !r.cycle.closed
    ? flagsOf(reviewViews(data, state, r.cycle.spec.id))
      .filter((f) => f.reviewId === r.id) : [];
  const remind = (toId: string, kind: "manual" | "escalation"): void => {
    const rec = reminderFor(state, r.cycle.spec.id, r.id, toId,
      v.personId, day, kind);
    dispatch({ type: "appr-remind", reminders: [rec] });
    const who = data.people.person(toId)?.name.en ?? "";
    toast.show(kind === "manual" ? `Reminder sent to ${who}.`
      : `Escalated to ${who}.`, () => dispatch({ type: "appr-remind-undo",
      ids: [rec.id] }));
  };
  const body = (): ReactNode => {
    if (mine) {
      if (r.cycle.stage === "shared") {
        return (<><ResultCard r={r} /><Acknowledge r={r} />
          <FeedbackLine employeeId={r.employeeId}
            apprCycleId={r.cycle.spec.id} /></>);
      }
      return <SelfForm r={r} />;
    }
    return (
      <div className={s.block}>
        <FeedbackLine employeeId={r.employeeId}
          apprCycleId={r.cycle.spec.id} />
        {flags.map((f) => (
          <p key={f.kind} className={s.flag}>{FLAG_WORD[f.kind]}. {f.text}</p>
        ))}
        {r.cycle.stage === "shared" || r.final !== null
          ? <ResultCard r={r} />
          : (vis.manager && (canEditMgr || r.managerSent
            || r.managerStarted)
            ? <ManagerPanel r={r} canEdit={canEditMgr} />
            : <><SuggestCard basis={r.suggestion.basis}
              rating={r.suggestion.rating} />
              <SelfSummary r={r} /></>)}
        {vis.moves && r.move !== null && (
          <p className={s.muted}>Moved from {r.move.from} to {r.move.to} in
            calibration: {r.move.reason}</p>)}
        {vis.internal && r.ack?.kind === "disagree" && (
          <p className={s.flag}>{r.name} disagrees with the result: {
            r.ack.note}</p>)}
        {vis.internal && r.ack?.kind === "ack" && (
          <p className={s.muted}>{r.name} acknowledged the result on {
            shortDay(r.ack.on)}.</p>)}
      </div>
    );
  };
  const notes = state.apprNotes.filter((n) => n.reviewId === r.id);
  const tabs = [
    { id: "review", label: mine && r.cycle.stage !== "shared"
      ? "My self review" : "Review", render: body },
    { id: "goals", label: "Goals and KPIs", render: () => (
      <ul className={s.rows}>
        {r.goals.length === 0 && <li className={s.row}>No goals set.</li>}
        {r.goals.map((g) => (
          <li key={g.id} className={s.row}>
            <span className={s.rowMain}>{g.title}
              <small>{g.progressPct}% of the target, {g.status === "done"
                ? "done" : g.status === "on-track" ? "on track"
                  : "at risk"}</small></span>
            <span>Weight {g.weight}%</span>
          </li>))}
      </ul>) },
    { id: "history", label: "History of ratings", render: () => (
      <TrendChart personId={r.employeeId} />) },
    ...(vis.internal ? [{ id: "notes", label: "Notes", render: () => (
      <div className={s.block}>
        <p className={s.muted}>Internal notes: the person never sees them.
        </p>
        <ul className={s.rows}>
          {notes.length === 0 && <li className={s.row}>No notes yet.</li>}
          {notes.map((n) => (
            <li key={n.id} className={s.row}>
              <span className={s.rowMain}>{n.text}
                <small>{data.people.person(n.byId)?.name.en}, {
                  shortDay(n.on)}</small></span>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => dispatch({ type: "appr-note-undo",
                  id: n.id })}>Remove</button>
            </li>))}
        </ul>
      </div>) }] : []),
  ];
  return (
    <>
      <RecordTabs title={`${r.name}, ${r.cycle.spec.name}`}
        back={backFor(state.role, r.cycle.spec.id)}
        avatar={{ id: r.employeeId, name: r.name }}
        status={{ word: STATUS_WORD[r.status], tone: "neutral" }}
        stats={[{ label: "Waiting on", value: ownerName },
          { label: "Since", value: shortDay(owner.since) },
          { label: owner.due === null ? "Step" : "Due",
            value: owner.due === null ? owner.step
              : shortDay(owner.due) }]}
        next={nextText(data, r, owner)}
        history={historyOf(data, state, r, vis)}
        tabs={tabs}
        actions={(
          <>
            {may && (
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => remind(owner.id!, "manual")}>
                Remind {ownerName}</button>)}
            {may && owner.escalateTo !== null &&
              owner.escalateTo !== v.personId && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => remind(owner.escalateTo!, "escalation")}>
                Escalate to {escName}</button>)}
            {owner.id !== null && owner.id !== v.personId &&
              <MessageButton personId={owner.id} />}
            {mine && r.managerId !== null &&
              <MessageButton personId={r.managerId} />}
            {vis.internal && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => setNoting(true)}>Add a note</button>)}
            {vis.pdf && (
              <DownloadPdf doc={() => summaryDoc(data, r, vis)}
                filename={`appraisal-summary-${r.employeeId}.pdf`}
                label="Appraisal summary (PDF)" />)}
          </>)} />
      <Sheet open={noting} title={`Note on ${r.name}'s appraisal`}
        onClose={() => setNoting(false)}>
        <form className={s.block} onSubmit={(e) => {
          e.preventDefault();
          if (note.trim() === "") return;
          const rec = { id: freshId("an", state.apprNotes),
            reviewId: r.id, byId: v.personId, on: day,
            text: note.trim() };
          dispatch({ type: "appr-note", note: rec });
          setNote("");
          setNoting(false);
          toast.show("Note added.", () => dispatch({
            type: "appr-note-undo", id: rec.id }));
        }}>
          <div className={s.field}>
            <label htmlFor="rn">Note (HR, the General manager and the
              manager line only)</label>
            <textarea id="rn" value={note}
              onChange={(e) => setNote(e.target.value)} />
          </div>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={note.trim() === ""}>Add note</button>
        </form>
      </Sheet>
    </>
  );
}
