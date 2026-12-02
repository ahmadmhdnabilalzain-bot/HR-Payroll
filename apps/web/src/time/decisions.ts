import type { DemoData } from "../demo/data/types";
import type { ClaimRow, CrewRequest } from "../demo/data/time-types";
import type { DemoState } from "../demo/state";
import type { TimeDecision } from "../demo/time-state";
import { personFor } from "../demo/time-off";
import type { Tone } from "../people/words";
import type { Who } from "./shared";

export type Phase = "paid" | "waiting" | "accepted" | "declined";

/**
 * May this viewer decide a time item about this person? Never their own
 * item; HR may decide any; everyone else decides their direct reports'.
 * One rule for the pages (useWho) and for the counts (time/counts.ts),
 * so a badge never counts what its page would not let the viewer decide.
 */
export function canDecideTime(d: DemoData, s: Pick<DemoState, "role">,
  forId: string): boolean {
  const me = personFor(d, s.role);
  return forId !== me && (s.role === "hr" ||
    d.people.approverOf(forId) === me);
}

/** Where a claim stands: the package's phase plus what was decided. */
export function phaseOf(c: ClaimRow, s: DemoState): Phase {
  if (c.phase === "paid") return "paid";
  const d: TimeDecision | undefined = s.timeDecided[c.id];
  return d === undefined ? "waiting"
    : d.verdict === "accept" ? "accepted" : "declined";
}

export function crewPhase(c: CrewRequest, s: DemoState): Phase {
  const d: TimeDecision | undefined = s.timeDecided[c.id];
  return d === undefined ? "waiting"
    : d.verdict === "accept" ? "accepted" : "declined";
}

/** The status as a word, its tone, with the one who decides if waiting. */
export function phaseWord(p: Phase, who: Who, decider: string)
  : [string, Tone] {
  switch (p) {
    case "paid": return ["Paid in October", "ok"];
    case "waiting": return [decider === who.me ? "Waiting for you"
      : `Waiting for ${who.name(decider)}`, "warn"];
    case "accepted": return ["Counts in November pay", "done"];
    case "declined": return ["Declined", "neutral"];
  }
}

/** "Signed off by Arjun Menon, Operations manager, 27 October". */
export function decidedLine(d: TimeDecision, who: Who, date: string)
  : string {
  const what = d.verdict === "accept" ? "Signed off" : "Declined";
  return `${what} by ${who.name(d.by)}, ${who.jobOf(d.by)}, ${date}`;
}
