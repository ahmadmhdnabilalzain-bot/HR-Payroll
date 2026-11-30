import type { QResult } from "./results";
import type { Say } from "./words";

/**
 * One result as the short words shown in a table cell and as the
 * explain panel's answer: "4.1 of 5", "83% yes", "Better tools (9)".
 */
export function figureText(r: QResult, say: Say): string {
  if (r.n === 0) return say("fig.none");
  if (r.kind === "rating") return say("fig.rating", { v: r.mean ?? 0 });
  if (r.kind === "yesno") {
    return say("fig.yes", { v: Math.round(((r.yes ?? 0) / r.n) * 100) });
  }
  if (r.kind === "text") {
    return say("fig.comments", { n: r.comments?.length ?? 0 });
  }
  const top = Object.entries(r.counts ?? {}).sort((a, b) => b[1] - a[1] ||
    a[0].localeCompare(b[0]))[0];
  return top === undefined ? say("fig.none")
    : say("fig.top", { o: top[0], n: top[1] });
}
