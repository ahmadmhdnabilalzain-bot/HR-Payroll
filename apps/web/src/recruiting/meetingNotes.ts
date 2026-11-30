import type { HomeNotification } from "../demo/data/home-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { itemHref } from "../item/href";
import { intViews, liveEntries, nameOf } from "./log";

/**
 * The note each panel member gets when an interview is booked from the
 * slots screen (the booking asks to tell the panel). Only steps taken
 * in the session make a note, never the seeded data, so no seeded
 * count moves. The note says whether a video-meeting link is on it;
 * the link itself is on the interview's page.
 */
export function bookedNotes(d: DemoData, s: DemoState, me: string)
  : (HomeNotification & { href: string })[] {
  const ivs = intViews(d, s);
  return liveEntries(s).flatMap((e) => {
    const o = e.op;
    if (o.kind !== "interview-book" || o.notify !== true ||
      !o.panelIds.includes(me) || e.by === me) {
      return [];
    }
    const id = `rint-${e.seq}`;
    const iv = ivs.find((x) => x.id === id);
    if (iv === undefined || iv.status === "cancelled") return [];
    const href = itemHref("rec-interview", id);
    return [{ id: `rec:booked:${e.seq}`, assigneeId: me, createdOn: {
      iso: e.on, display: d.hiring.dateText(e.on) }, agoText: "Today",
    level: "action" as const, title: `${nameOf(d, e.by)}, interview ` +
      `booked: ${iv.stageName}`, body: `${d.hiring.dateText(iv.iso)} at ` +
      `${iv.time}, candidate ${iv.candidateId}. ${iv.meetingLink === ""
        ? "No video-meeting link yet." : "A video-meeting link is on " +
          "the interview."}`,
    read: false, source: { kind: "hiring", id }, target: href, href }];
  });
}
