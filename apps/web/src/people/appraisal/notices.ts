import type { HomeNotification } from "../../demo/data/home-types";
import type { DemoData } from "../../demo/data/types";
import { hrefOf } from "../../demo/route";
import type { DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { growthHref, shortDay } from "../team/common";
import { cycleViews, reviewViews } from "./model";

/**
 * Bell notices the appraisal steps made in the demo: a reminder or an
 * escalation to the person who owes a step, the result shared to the
 * person, a disagreement for HR, locked ratings for the General
 * manager. Each opens its record page. The seeded notices come from
 * the data; these are only what people did here. Nothing here is a
 * decision, so no count of "Waiting for a decision" moves.
 */
export function appraisalNotes(d: DemoData, s: DemoState)
  : (HomeNotification & { href: string })[] {
  const me = personFor(d, s.role);
  if (s.role === "it") return [];
  const name = (id: string): string => d.people.person(id)?.name.en ?? "";
  const cycles = cycleViews(d, s);
  const cycleName = (id: string): string =>
    cycles.find((c) => c.spec.id === id)?.spec.name ?? "";
  const out: (HomeNotification & { href: string })[] = [];
  const add = (id: string, on: string, level: HomeNotification["level"],
    title: string, body: string, kind: string, ref: string,
    href: string): void => {
    out.push({ id: `note-appr-${id}`, assigneeId: me,
      createdOn: { iso: on, display: shortDay(on) }, agoText: "Today",
      level, title, body, read: false, source: { kind, id: ref },
      target: href, href });
  };
  const recordOf = (reviewId: string | null, cycleId: string): string =>
    reviewId === null
      ? growthHref("appraisals", cycleId, "calibration")
      : hrefOf("people", "appraisal", reviewId);
  for (const r of s.apprReminders.filter((x) => x.toId === me)) {
    const by = r.byId === "auto" ? "The reminder rule" : name(r.byId);
    add(r.id, r.on, "action", r.kind === "escalation"
      ? "An appraisal step was escalated to you"
      : "Reminder: an appraisal step is waiting for you",
    `${by}: ${cycleName(r.cycleId)}.`, "appraisal", r.reviewId ??
      r.cycleId, recordOf(r.reviewId, r.cycleId));
  }
  for (const c of cycles) {
    const signed = s.apprSigned[c.spec.id];
    const rows = reviewViews(d, s, c.spec.id);
    if (signed !== undefined) {
      const mine = rows.find((x) => x.employeeId === me);
      if (mine !== undefined) {
        add(`shared-${mine.id}`, signed.on, "info",
          "Your appraisal result is shared", `${c.spec.name}. Read it ` +
          "and tell HR you have seen it.", "appraisal", mine.id,
          hrefOf("people", "appraisal", mine.id));
      }
    }
    if (c.locked && !c.closed && s.role === "gm" && c.stage === "signoff") {
      add(`locked-${c.spec.id}`, s.apprLocked[c.spec.id] ?? d.people.asOf,
        "action", "Ratings are locked: sign off and share",
        c.spec.name, "appraisal", c.spec.id,
        growthHref("appraisals", c.spec.id, "calibration"));
    }
    if (s.role === "hr") {
      for (const r of rows.filter((x) => x.ack?.kind === "disagree")) {
        add(`disagree-${r.id}`, r.ack!.on, "action",
          `${r.name} disagrees with their result`, c.spec.name,
          "appraisal", r.id, hrefOf("people", "appraisal", r.id));
      }
    }
  }
  return out;
}
