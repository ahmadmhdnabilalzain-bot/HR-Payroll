import { useLocale } from "../../i18n/LocaleProvider";
import { useState } from "react";
import type { ApprLate } from "../../demo/data/appraisal-rules";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { Avatar } from "../../ui/Avatar";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit/Card";
import { StatusChip } from "../../ui/kit/StatusChip";
import type { KitTone } from "../../ui/kit/tone";
import { LinkItem } from "../../ui/RowLink";
import { useToast } from "../../ui/Toast";
import { useMe } from "../team/common";
import t from "../team/team.module.css";
import { STATUS_WORD, type CycleView, type ReviewStatus,
  type ReviewView } from "./model";
import { ratingWords } from "./pieces";
import { ownerOf, reminderFor } from "./record";
import { W } from "./words";
import s from "./appraisal.module.css";

const TONE: Record<ReviewStatus, KitTone> = { "not-started": "neutral",
  "self-draft": "neutral", "self-in": "info", "manager-draft": "info",
  "manager-in": "attention", locked: "attention", shared: "positive",
  acknowledged: "positive" };

type Seg = "all" | "todo" | "mgr" | "cal" | "late";

/** Every review of the cycle: who has it now, and a way to nudge them. */
export function ReviewsTab(p: { c: CycleView; rows: ReviewView[];
  late: ApprLate[] }) {
  const { t: tr } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = useMe();
  const [seg, setSeg] = useState<Seg>("all");
  const [q, setQ] = useState("");
  const day = data.people.asOf;
  const lateIds = new Set(p.late.flatMap((l) => l.reviewId === null ? []
    : [l.reviewId]));
  const match: Record<Seg, (r: ReviewView) => boolean> = {
    all: () => true,
    todo: (r) => r.status === "not-started" || r.status === "self-draft",
    mgr: (r) => r.status === "self-in" || r.status === "manager-draft",
    cal: (r) => r.status === "manager-in" || r.status === "locked",
    late: (r) => lateIds.has(r.id) };
  const label: Record<Seg, string> = { all: W.all, todo: W.notStarted,
    mgr: W.waitingMgr, cal: W.withCal, late: W.late };
  const shown = p.rows.filter((r) => match[seg](r) &&
    `${r.name} ${r.title} ${r.managerName}`.toLowerCase()
      .includes(q.trim().toLowerCase()));
  const remind = (r: ReviewView): void => {
    const o = ownerOf(data, state, r);
    if (o.id === null) return;
    const rec = reminderFor(state, p.c.spec.id, r.id, o.id, me.id, day);
    dispatch({ type: "appr-remind", reminders: [rec] });
    toast.show(tr("swPeopleRest.revReminderSent",
      { name: data.people.person(o.id)?.name.en ?? "" }),
      () => dispatch({ type: "appr-remind-undo", ids: [rec.id] }));
  };
  const canNudge = (r: ReviewView): boolean => state.role === "hr" &&
    !p.c.closed && !p.c.locked && ownerOf(data, state, r).id !== null &&
    (r.status === "not-started" || r.status === "self-draft" ||
      r.status === "self-in" || r.status === "manager-draft");
  return (
    <div className={s.block}>
      <div className={s.actions} role="group"
        aria-label={tr("swPeopleRest.rvShow")}>
        {(Object.keys(match) as Seg[]).map((k) => (
          <button key={k} type="button" aria-pressed={seg === k}
            className={`${b.btn} ${seg === k ? b.primary : b.secondary}`}
            onClick={() => setSeg(k)}>{label[k]}{" "}
            {p.rows.filter(match[k]).length}</button>))}
      </div>
      <div className={s.field}>
        <label htmlFor="rq">{tr("swPeopleRest.rvSearch")}</label>
        <input id="rq" type="search" value={q}
          onChange={(e) => setQ(e.target.value)} />
      </div>
      <Card as="div" variant="flat" pad="none">
        <ul className={s.rows}>
          {shown.length === 0 && <li className={s.row}>{W.empty}</li>}
          {shown.map((r) => (
            <LinkItem key={r.id} className={s.row}
              href={hrefOf("people", "appraisal", r.id)}>
              <Avatar id={r.employeeId} name={r.name} size={32} />
              <a className={s.rowMain}
                href={hrefOf("people", "appraisal", r.id)}>
                {r.name}
                <small>{tr("swPeopleRest.rvLine", { title: r.title,
                  grade: r.gradeCode, manager: r.managerName })}</small>
              </a>
              <span className={s.rowActions}>
                <StatusChip tone={TONE[r.status]}>{
                  STATUS_WORD[r.status]}</StatusChip>
                <span className={t.sub}>{r.finalRating === null
                  ? tr(r.selfSent ? "swPeopleRest.rvSelfIn"
                    : "swPeopleRest.rvNotRated")
                  : ratingWords(r.finalRating)}</span>
                {canNudge(r) && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    aria-label={tr("swPeopleRest.rvRemindAbout",
                      { name: r.name })}
                    onClick={() => remind(r)}>{tr(
                      "swPeopleRest.rvRemind")}</button>)}
              </span>
            </LinkItem>))}
        </ul>
      </Card>
    </div>
  );
}
