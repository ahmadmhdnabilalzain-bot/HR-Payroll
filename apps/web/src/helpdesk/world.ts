import type { Article, Canned, DeskState, Message, Queue, SlaPolicy,
  Ticket, Visit, World } from "./model";
import { SEED_ARTICLES, SEED_CANNED, SEED_MESSAGES, SEED_POLICIES,
  SEED_QUEUES, SEED_TICKETS, SEED_VISITS } from "./seed";

/** Seeded rows in front, a state row with the same id replacing its seed
 * row in place (an action on a seeded row copies it to state). */
function merge<T extends { id: string }>(seed: readonly T[],
  own: readonly T[]): T[] {
  const mine = new Map(own.map((r) => [r.id, r]));
  const seeded = new Set(seed.map((r) => r.id));
  return [...seed.map((r) => mine.get(r.id) ?? r),
    ...own.filter((r) => !seeded.has(r.id))];
}

export function world(s: DeskState): World {
  return { tickets: merge(SEED_TICKETS, s.tickets),
    messages: merge(SEED_MESSAGES, s.messages),
    queues: merge(SEED_QUEUES, s.queues),
    policies: merge(SEED_POLICIES, s.policies),
    canned: merge(SEED_CANNED, s.canned).filter((c) => c.title.en !== ""),
    articles: merge(SEED_ARTICLES, s.articles),
    visits: merge(SEED_VISITS, s.visits) };
}

export const ticketOf = (w: World, id: string): Ticket | undefined =>
  w.tickets.find((t) => t.id === id);
export const ticketByRef = (w: World, ref: string): Ticket | undefined =>
  w.tickets.find((t) => t.ref === ref);
export const queueOf = (w: World, id: string): Queue | undefined =>
  w.queues.find((q) => q.id === id);
export const policyOf = (w: World, t: Ticket): SlaPolicy => {
  const q = queueOf(w, t.queueId);
  return w.policies.find((p) => p.id === q?.policyId) ?? w.policies[0]!;
};
export const articleOf = (w: World, id: string): Article | undefined =>
  w.articles.find((a) => a.id === id);
export const cannedOf = (w: World, id: string): Canned | undefined =>
  w.canned.find((c) => c.id === id);
export const visitOf = (w: World, id: string): Visit | undefined =>
  w.visits.find((v) => v.id === id);

/** A ticket's thread, oldest first. */
export const threadOf = (w: World, ticketId: string): Message[] =>
  w.messages.filter((m) => m.ticketId === ticketId)
    .sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));

/** Tickets that can still change. */
export const isOpen = (t: Ticket): boolean => t.status !== "resolved" &&
  t.status !== "closed";
