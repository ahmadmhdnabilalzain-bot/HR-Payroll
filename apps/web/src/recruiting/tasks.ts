import type { HomeNotification, HomeTask } from
  "../demo/data/home-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { itemHref } from "../item/href";
import { candViews, intViews, liveEntries, nameOf, remId, reminders }
  from "./log";
import { bookedNotes } from "./meetingNotes";
import { offerViews } from "./offers";

/**
 * What recruiting adds to Home. Only steps taken in the session make a
 * To do row or a note (the same rule as the request catalogue), so the
 * seeded counts (HR 13 and GM 9 open tasks, "Waiting for a decision" 4)
 * never move. The seeded work, such as feedback already late, is under
 * the page's own counter, "Hiring" (`hiringCount`).
 */

type Row = HomeTask & { href: string };

const row = (me: string, id: string, title: string, detail: string,
  href: string, soon: boolean): Row => ({ id, assigneeId: me, title,
  detail, dueOn: null, dueText: soon ? "Soon" : "", urgency: "soon",
  priority: "normal", status: "open", completedOn: null,
  source: { kind: "checklist", id }, subjectEmployeeId: null,
  target: href, href });

export function recruitingTasks(d: DemoData, s: DemoState): Row[] {
  const me = personFor(d, s.role);
  const live = liveEntries(s);
  const out: Row[] = [];
  const sessionHeld = new Set(live.flatMap((e) => e.op.kind ===
    "interview-held" ? [e.op.interviewId] : []));
  for (const iv of intViews(d, s)) {
    const mine = iv.status === "held" && iv.missing.includes(me) &&
      (!iv.seeded || sessionHeld.has(iv.id));
    if (mine) {
      out.push(row(me, `rec:card:${iv.id}`, "Fill in your scorecard: " +
        `${iv.stageName}`, `Candidate ${iv.candidateId}`,
      itemHref("rec-interview", iv.id), true));
    }
  }
  for (const o of offerViews(d, s)) {
    if (o.seeded || o.state !== "signing" || o.next === null) continue;
    if (o.next.personId === me) {
      out.push(row(me, `rec:offer:${o.id}`, "Sign off the offer for " +
        o.title, `Offer ${o.number}`, itemHref("rec-offer", o.id), true));
    }
  }
  if (s.role === "hr") {
    for (const o of offerViews(d, s)) {
      const answered = live.some((e) => e.op.kind === "offer-answer" &&
        e.op.offerId === o.id && e.op.answer === "accepted");
      if (answered && o.state === "accepted" && o.handoff === null) {
        out.push(row(me, `rec:handoff:${o.id}`, "Start the joiner " +
          `checklist for ${o.title}`, `Offer ${o.number}`,
        itemHref("rec-offer", o.id), true));
      }
    }
  }
  return out;
}

export function recruitingNotes(d: DemoData, s: DemoState)
  : (HomeNotification & { href: string })[] {
  const me = personFor(d, s.role);
  return [...liveEntries(s).flatMap((e) => {
    if (e.op.kind !== "remind" || e.op.toId !== me || e.by === me) {
      return [];
    }
    const href = itemHref("rec-reminder", remId(e.op.interviewId,
      e.op.toId));
    return [{ id: `rec:remind:${e.seq}`, assigneeId: me, createdOn: {
      iso: e.on, display: d.hiring.dateText(e.on) }, agoText: "Today",
    level: "action" as const, title: `${nameOf(d, e.by)}, feedback ` +
      "reminder", body: "Your scorecard is due on an interview.",
    read: false, source: { kind: "hiring", id: e.op.interviewId },
    target: href, href }];
  }), ...bookedNotes(d, s, me)];
}

/**
 * The page's own counter, "Hiring": the recruiting work waiting for
 * this role. It is not "Waiting for a decision" and not a To do count.
 */
export function hiringCount(d: DemoData, s: DemoState): number {
  const me = personFor(d, s.role);
  if (s.role === "hr") {
    const late = reminders(d, s).filter((r) => r.overdue).length;
    const offers = offerViews(d, s).filter((o) => o.state === "signing" ||
      o.state === "ready").length;
    const fresh = candViews(d, s).filter((c) => c.stageNow === "applied")
      .length;
    return late + offers + fresh;
  }
  if (s.role === "gm") {
    return offerViews(d, s).filter((o) => o.state === "signing" &&
      o.next?.personId === me).length;
  }
  return reminders(d, s).filter((r) => r.interviewerId === me).length;
}
