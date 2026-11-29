import type { ApprLate } from "../../demo/data/appraisal-rules";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { FilterList } from "../../ui/templates";
import { Status, useMe, type Tone } from "../team/common";
import s from "../team/team.module.css";
import { STATUS_WORD, type CycleView, type ReviewStatus,
  type ReviewView } from "./model";
import { ratingWords } from "./pieces";
import { ownerOf, reminderFor } from "./record";
import { W } from "./words";

const TONE: Record<ReviewStatus, Tone> = { "not-started": "plain",
  "self-draft": "plain", "self-in": "open", "manager-draft": "open",
  "manager-in": "warn", locked: "warn", shared: "ok",
  acknowledged: "ok" };

/** Every review of the cycle: who has it now, and a way to nudge them. */
export function ReviewsTab(p: { c: CycleView; rows: ReviewView[];
  late: ApprLate[] }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = useMe();
  const day = data.people.asOf;
  const lateIds = new Set(p.late.flatMap((l) => l.reviewId === null ? []
    : [l.reviewId]));
  const remind = (r: ReviewView): void => {
    const o = ownerOf(data, state, r);
    if (o.id === null) return;
    const rec = reminderFor(state, p.c.spec.id, r.id, o.id, me.id, day);
    dispatch({ type: "appr-remind", reminders: [rec] });
    toast.show(`Reminder sent to ${data.people.person(o.id)?.name.en}.`,
      () => dispatch({ type: "appr-remind-undo", ids: [rec.id] }));
  };
  const canNudge = (r: ReviewView): boolean => state.role === "hr" &&
    !p.c.closed && !p.c.locked && ownerOf(data, state, r).id !== null &&
    (r.status === "not-started" || r.status === "self-draft" ||
      r.status === "self-in" || r.status === "manager-draft");
  return (
    <FilterList title={W.reviews} rows={p.rows} rowKey={(r) => r.id}
      searchText={(r) => `${r.name} ${r.title} ${r.managerName}`}
      avatar={(r) => ({ id: r.employeeId, name: r.name })}
      rowHref={(r) => hrefOf("people", "appraisal", r.id)}
      segments={[
        { id: "all", label: W.all, match: () => true },
        { id: "todo", label: W.notStarted, match: (r) =>
          r.status === "not-started" || r.status === "self-draft" },
        { id: "mgr", label: W.waitingMgr, match: (r) =>
          r.status === "self-in" || r.status === "manager-draft" },
        { id: "cal", label: W.withCal, match: (r) =>
          r.status === "manager-in" || r.status === "locked" },
        { id: "late", label: W.late, match: (r) => lateIds.has(r.id) },
      ]}
      rowActions={(r) => canNudge(r) ? (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          aria-label={`Remind about ${r.name}`}
          onClick={() => remind(r)}>Remind</button>) : null}
      columns={[
        { key: "p", label: W.person, render: (r) => (
          <span className={s.name}>
            <span>{r.name}</span>
            <span className={s.sub}>{r.title}, {r.gradeCode}</span>
          </span>) },
        { key: "s", label: W.status, render: (r) => (
          <Status tone={TONE[r.status]}>{STATUS_WORD[r.status]}</Status>) },
        { key: "r", label: W.finalCol, render: (r) => r.finalRating === null
          ? (r.selfSent ? "Self review in" : "Not rated yet")
          : ratingWords(r.finalRating) },
        { key: "m", label: W.reviewer, render: (r) => r.managerName },
      ]}
      empty={W.empty} />
  );
}
