import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { PointsAction } from "../points/state";
import type { PollAction } from "../polls/state";
import type { XtraSwitchAction } from "./state";
import { XTRA_TITLE } from "./words";

/**
 * The audit line for every step of the two extras: the Setup switches,
 * polls and points. Never a vote, never a message, never a points
 * figure: the trail says who did what to which item.
 */
export function xtraSwitchAudit(a: XtraSwitchAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.type === "xtra-switch") {
    return c.make(`setup.xtra-${a.on ? "on" : "off"}`, "setup",
      { kind: "engage-extras", id: a.feature,
        label: XTRA_TITLE[a.feature].en },
      `${c.who} switched ${XTRA_TITLE[a.feature].en} ` +
        `${a.on ? "on" : "off"}.`);
  }
  const e = c.s.xtraLog.find((x) => x.id === a.id);
  if (e === undefined) return null;
  return c.make("setup.xtra-undone", "setup",
    { kind: "engage-extras", id: e.feature,
      label: XTRA_TITLE[e.feature].en },
    `${c.who} took back a change to ${XTRA_TITLE[e.feature].en}.`);
}

export function pollAudit(a: PollAction, c: AuditCtx): AuditAddition | null {
  const d = c.s.xpolls.defs;
  if (a.type === "poll-vote") {
    const q = d[a.pollId];
    // An anonymous poll (or one not known here) never names the voter.
    const named = q !== undefined && !q.anonymous;
    return c.make("people.poll-voted", "people",
      { kind: "poll", id: a.pollId, label: q?.question ?? "Poll" },
      named ? `${c.who} voted in a poll.` : "Someone voted in a poll.");
  }
  const verb = a.op === "save" ? "saved as a draft"
    : a.op === "publish" ? "published" : "closed";
  return c.make(`people.poll-${a.op}`, "people",
    { kind: "poll", id: a.def.id, label: a.def.question },
    `${c.who} ${verb} the poll "${a.def.question}".`);
}

export function pointsAudit(a: PointsAction, c: AuditCtx)
  : AuditAddition | null {
  const nm = (id: string): string => c.d.people.person(id)?.name.en ?? id;
  switch (a.type) {
    case "points-grant": return c.make("people.points-given", "people",
      { kind: "praise", id: a.kudoId, label: "Praise post" },
      `${c.who} gave points to ${nm(a.to)} with a praise post.`);
    case "points-redeem": return c.make("people.redeem-requested",
      "people", { kind: "reward", id: a.itemId, label: a.itemId },
      `${c.who} asked to redeem a reward.`);
    case "points-redeem-decide": return c.make(
      a.decision === "sign-off" ? "people.redeem-signed-off"
        : "people.redeem-declined", "people",
      { kind: "redemption", id: a.id, label: "Reward request" },
      `${c.who} ${a.decision === "sign-off" ? "signed off" : "declined"} ` +
        "a reward request.");
    case "points-report": return c.make("people.points-reported",
      "people", { kind: "praise", id: a.kudoId, label: "Praise post" },
      `${c.who} reported a praise post for review.`);
    case "points-report-resolve": return c.make(
      "people.points-report-resolved", "people",
      { kind: "report", id: a.id, label: "Misuse report" },
      `${c.who} resolved a misuse report.`);
    case "reward-save": return c.make("people.reward-saved", "people",
      { kind: "reward", id: a.item.id, label: a.item.name },
      `${c.who} saved the reward "${a.item.name}".`);
  }
}
