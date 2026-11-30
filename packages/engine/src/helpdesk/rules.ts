import type { Priority } from "./sla";

/**
 * How a new ticket finds its queue and priority and who it is given to.
 * Pure: no clock, no randomness.
 */
export type AutoAssign = "manual" | "round-robin" | "least-loaded";

/** What the routing reads of a queue. */
export interface RoutedQueue {
  id: string;
  kind: "customer" | "staff";
  members: readonly string[];
  auto: AutoAssign;
  keywords: readonly string[];
  /** The last member given a ticket (round robin); "" for none. */
  last: string;
}

/** Lower case words of a text (letters and digits, Arabic included). */
export function words(text: string): string[] {
  return text.toLowerCase().split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1);
}

/** The first queue whose keywords appear in the text; else the default
 * for the kind (the first queue of that kind). */
export function routeQueue(text: string, kind: "customer" | "staff",
  queues: readonly RoutedQueue[]): { queueId: string; why: string } |
  null {
  const ws = new Set(words(text));
  const of = queues.filter((q) => q.kind === kind);
  for (const q of of) {
    const hit = q.keywords.find((k) => ws.has(k.toLowerCase()));
    if (hit !== undefined) return { queueId: q.id, why: `word:${hit}` };
  }
  const d = of[0];
  return d === undefined ? null : { queueId: d.id, why: "default" };
}

const URGENT = ["urgent", "outage", "down", "emergency", "عاجل", "متوقف"];
const HIGH = ["asap", "cannot", "blocked", "failed", "error", "متعطل"];

/** Priority from the words used: urgent words, then high words, else
 * normal. An agent can always change it. */
export function routePriority(text: string): { priority: Priority;
  why: string } {
  const ws = words(text);
  const u = URGENT.find((k) => ws.includes(k));
  if (u !== undefined) return { priority: "urgent", why: `word:${u}` };
  const h = HIGH.find((k) => ws.includes(k));
  if (h !== undefined) return { priority: "high", why: `word:${h}` };
  return { priority: "normal", why: "default" };
}

const STEPS: readonly Priority[] = ["low", "normal", "high", "urgent"];

/** One priority step up (urgent stays urgent). */
export function raise(p: Priority): Priority {
  return STEPS[Math.min(STEPS.indexOf(p) + 1, STEPS.length - 1)] ?? p;
}

/** Who a new ticket goes to, by the queue's rule. Manual: nobody. Round
 * robin: the member after the last one given a ticket. Least loaded: the
 * member with the fewest open tickets (`load`), ties to the first. */
export function pickAssignee(q: RoutedQueue,
  load: (member: string) => number): string | null {
  if (q.auto === "manual" || q.members.length === 0) return null;
  if (q.auto === "round-robin") {
    const i = q.members.indexOf(q.last);
    return q.members[(i + 1) % q.members.length] ?? null;
  }
  let best: string | null = null;
  let bestN = Number.POSITIVE_INFINITY;
  for (const m of q.members) {
    const n = load(m);
    if (n < bestN) { best = m; bestN = n; }
  }
  return best;
}
