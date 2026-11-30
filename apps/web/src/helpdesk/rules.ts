import type { Article, AutoAssign, Priority, Queue, Ticket } from "./model";

/**
 * The helpdesk's documented rules, all pure (the explain drawers quote
 * them): how a new ticket finds its queue and priority, who it is given
 * to, which articles are suggested, and how a pasted e-mail becomes a
 * ticket or joins one. No clock, no randomness.
 */

/** Lower case words of a text (letters and digits, Arabic included). */
export function words(text: string): string[] {
  return text.toLowerCase().split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1);
}

const STOP = new Set(["the", "and", "for", "with", "this", "that", "from",
  "have", "has", "are", "was", "not", "you", "your", "our", "can", "please",
  "hello", "dear", "thanks", "thank", "regards", "كيف", "في", "من", "على",
  "هذا", "مع", "الى", "إلى"]);

const keep = (ws: string[]): string[] => ws.filter((w) =>
  w.length > 2 && !STOP.has(w));

/** The first queue whose keywords appear in the text; else the default
 * for the kind (the first queue of that kind). */
export function routeQueue(text: string, kind: "customer" | "staff",
  queues: readonly Queue[]): { queueId: string; why: string } | null {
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
const HIGH = ["asap", "cannot", "blocked", "failed", "error", "لا يعمل"];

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

/** Open tickets (not resolved or closed) of a person. */
export const loadOf = (tickets: readonly Ticket[], id: string): number =>
  tickets.filter((t) => t.assignee === id && t.status !== "resolved" &&
    t.status !== "closed").length;

/** Who a new ticket goes to, by the queue's rule. Manual: nobody. Round
 * robin: the member after the last one given a ticket. Least loaded: the
 * member with the fewest open tickets, ties to the first listed. */
export function pickAssignee(q: Queue, tickets: readonly Ticket[]):
  string | null {
  const mode: AutoAssign = q.auto;
  if (mode === "manual" || q.members.length === 0) return null;
  if (mode === "round-robin") {
    const i = q.members.indexOf(q.last);
    return q.members[(i + 1) % q.members.length] ?? null;
  }
  let best: string | null = null;
  let bestN = Number.POSITIVE_INFINITY;
  for (const m of q.members) {
    const n = loadOf(tickets, m);
    if (n < bestN) { best = m; bestN = n; }
  }
  return best;
}

export interface Suggestion { article: Article; score: number;
  matched: string[] }

/** Published articles for this audience that share words with the ticket,
 * best first, at most `max`. Score: shared words (three letters or more):
 * a title word counts 2, a tag 2, a body word 1, and a word from the
 * ticket's subject counts double. Needs two points at least. */
export function suggestArticles(subject: string, body: string,
  articles: readonly Article[], kind: "customer" | "staff", max = 3):
  Suggestion[] {
  const inSubject = new Set(keep(words(subject)));
  const ws = new Set([...inSubject, ...keep(words(body))]);
  const out: Suggestion[] = [];
  for (const a of articles) {
    if (!a.published) continue;
    if (a.audience !== "both" && a.audience !==
      (kind === "customer" ? "customers" : "staff")) continue;
    const title = new Set(keep(words(`${a.title.en} ${a.title.ar}`)));
    const tags = new Set(a.tags.map((t) => t.toLowerCase()));
    const text = new Set(keep(words(`${a.body.en} ${a.body.ar}`)));
    const matched: string[] = [];
    let score = 0;
    for (const w of ws) {
      const p = ((title.has(w) ? 2 : 0) + (tags.has(w) ? 2 : 0) +
        (text.has(w) ? 1 : 0)) * (inSubject.has(w) ? 2 : 1);
      if (p > 0) { score += p; matched.push(w); }
    }
    if (score >= 2) out.push({ article: a, score, matched });
  }
  return out.sort((x, y) => y.score - x.score ||
    (x.article.id < y.article.id ? -1 : 1)).slice(0, max);
}

export interface Mail { from: string; fromName: string; subject: string;
  body: string }

export type MailVerdict =
  | { kind: "reply"; ref: string }
  | { kind: "new" }
  | { kind: "ignored"; why: "auto-reply" | "no-address" | "empty" };

const REF = /\[?(HD-\d{4})\]?/i;
const AUTO = new RegExp("^(automatic reply|auto[- ]?reply|out of office|" +
  "undeliverable|رد تلقائي)", "i");

/** What a pasted e-mail is: a reply to a ticket when the subject carries
 * its reference (HD-0001), an automatic reply that is not turned into a
 * ticket, or a new ticket. Nothing is received from a mailbox: the demo
 * channel is labelled where it is used. */
export function readMail(m: Mail): MailVerdict {
  if (!/^[^\s@]+@[^\s@]+$/.test(m.from.trim())) {
    return { kind: "ignored", why: "no-address" };
  }
  if (AUTO.test(m.subject.trim())) {
    return { kind: "ignored", why: "auto-reply" };
  }
  if (m.subject.trim() === "" && m.body.trim() === "") {
    return { kind: "ignored", why: "empty" };
  }
  const r = REF.exec(m.subject);
  return r === null ? { kind: "new" }
    : { kind: "reply", ref: (r[1] ?? "").toUpperCase() };
}

/** One step more urgent (the automatic escalation at a breach). */
export function raise(p: Priority): Priority {
  return p === "low" ? "normal" : p === "normal" ? "high" : "urgent";
}
