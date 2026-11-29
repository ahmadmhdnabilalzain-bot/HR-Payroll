// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../../demo/data/types";
import { hrefOf } from "../../demo/route";
import type { DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { sessionNote } from "../../home/inbox/session-rows";
import type { NoteRow } from "../../kernel/define";
import { sessionRequests } from "../papers/session-requests";

/**
 * Bell rows for what staff ask HR in the demo (a question, an air
 * ticket, a change of details): HR hears of a new one while it waits,
 * the person hears each answer. The Home count is the Staff requests
 * tile (papers/model.ts `queueRows`), not a To-do row here, so one
 * request is not counted twice.
 */
const nameOf = (d: DemoData, id: string): string =>
  d.people.person(id)?.name.en ?? id;

const WHAT: Record<string, [string, string]> = {
  "other": ["asked HR a question", "سأل الموارد البشرية سؤالاً"],
  "air-ticket": ["asked for an air ticket", "طلب تذكرة سفر"],
  "profile-change": ["asked to change their details",
    "طلب تغيير بياناته"] };

/** Where the person sees their own request. */
const mineHref = (kind: string, id: string): string =>
  kind === "other" ? hrefOf("me", "hr-requests", id)
    : kind === "profile-change" ? hrefOf("me", "change-details")
      : hrefOf("me", "hr-requests");

export function requestNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  const out: NoteRow[] = [];
  for (const r of sessionRequests(d, s)) {
    const [en, ar] = WHAT[r.kind] ?? ["sent a request", "أرسل طلباً"];
    // HR works the queue, whoever the record names as its owner.
    if (s.role === "hr" && r.status === "open") {
      out.push(sessionNote(me, `req-ask:${r.id}:${me}`, r.raisedOn,
        `${nameOf(d, r.employeeId)} ${en}`, r.title, r.href,
        { title: `${nameOf(d, r.employeeId)} ${ar}`, text: r.title }));
    }
  }
  for (const r of sessionRequests(d, s)) {
    if (r.employeeId !== me) continue;
    const href = mineHref(r.kind, r.id);
    const step = s.reqSteps[r.id];
    if (r.kind !== "other" && step !== undefined) {
      const yes = r.status !== "declined";
      out.push(sessionNote(me, `req-step:${r.id}:${me}:${step.status}`,
        step.on, yes ? `HR answered: ${r.title}`
          : `HR declined: ${r.title}`, `By ${nameOf(d, step.by)}.`, href,
        { title: yes ? `ردّت الموارد البشرية: ${r.title}`
          : `رفضت الموارد البشرية: ${r.title}`,
        text: `من ${nameOf(d, step.by)}.` }, "info"));
    }
  }
  for (const rp of s.reqReplies) {
    const t = sessionRequests(d, s).find((r) => r.id === rp.ticketId);
    if (t === undefined || t.employeeId !== me || rp.from !== "hr") {
      continue;
    }
    out.push(sessionNote(me, `req-reply:${rp.id}:${me}`, rp.on,
      `HR replied to your question: ${t.title}`, rp.text,
      mineHref("other", t.id),
      { title: `ردّت الموارد البشرية على سؤالك: ${t.title}`,
        text: rp.text }, "info"));
  }
  return out;
}
