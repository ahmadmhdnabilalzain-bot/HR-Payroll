import type { RecEntry } from "../demo/recruiting-state";

/**
 * The video-meeting link of an interview: plain text a person typed,
 * checked to be an https address. There is no meeting-room
 * integration here; the full meeting scheduler is another module's,
 * and `meetingLink` on the interview is the seam it fills.
 */

export type LinkProblem = "not-https" | "bad-address" | "too-long";

/** null when the link may be saved; "" (no link) is allowed. */
export function linkProblem(link: string): LinkProblem | null {
  const t = link.trim();
  if (t === "") return null;
  if (t.length > 500) return "too-long";
  if (!/^https:\/\//i.test(t)) return "not-https";
  let url: URL;
  try {
    url = new URL(t);
  } catch {
    return "bad-address";
  }
  const host = url.hostname;
  if (url.protocol !== "https:" || !host.includes(".") ||
    /\s/.test(t) || host.startsWith(".") || host.endsWith(".")) {
    return "bad-address";
  }
  return null;
}

/** The link in force for one interview: the booking's, then the
 * latest change. Entries come in already without the undone ones. */
export function linkOf(live: readonly RecEntry[], interviewId: string)
  : string {
  let link = "";
  for (const e of live) {
    const o = e.op;
    if (o.kind === "interview-book" && `rint-${e.seq}` === interviewId) {
      link = o.meetingLink ?? "";
    }
    if (o.kind === "interview-link" && o.interviewId === interviewId) {
      link = o.link;
    }
  }
  return link;
}
