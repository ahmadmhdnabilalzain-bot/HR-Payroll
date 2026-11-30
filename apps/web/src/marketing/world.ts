import type { MktState, World } from "./model";
import {
  SEED_CAMPAIGNS, SEED_CONNECTIONS, SEED_CONSENTS, SEED_CONTENT,
  SEED_CONTENT_MORE,
  SEED_DELIVERIES, SEED_EVENTS, SEED_FORMS, SEED_HISTORY, SEED_LINKS,
  SEED_PEOPLE, SEED_POSTS, SEED_REGISTRATIONS, SEED_SEGMENTS,
  SEED_SPENDS, SEED_SUBMISSIONS, SEED_TEMPLATES,
} from "./seed";

/** Seeded rows in front; a state row with the same id replaces its seed
 * row in place (an action on a seeded row copies it to the state). */
function merge<T extends { id: string }>(seed: readonly T[],
  own: readonly T[]): T[] {
  const mine = new Map(own.map((r) => [r.id, r]));
  const seeded = new Set(seed.map((r) => r.id));
  return [...seed.map((r) => mine.get(r.id) ?? r),
    ...own.filter((r) => !seeded.has(r.id))];
}

/** The seeded rows and the ones made in the demo, as one world. */
export function world(s: MktState): World {
  return {
    campaigns: merge(SEED_CAMPAIGNS, s.campaigns),
    templates: merge(SEED_TEMPLATES, s.templates),
    segments: merge(SEED_SEGMENTS, s.segments),
    people: merge(SEED_PEOPLE, s.people),
    consents: [...SEED_CONSENTS, ...s.consents],
    deliveries: [...SEED_DELIVERIES, ...s.deliveries],
    posts: [...SEED_POSTS, ...s.posts],
    spends: merge(SEED_SPENDS, s.spends).filter((x) => x.removed !== true),
    links: merge(SEED_LINKS, s.links),
    forms: merge(SEED_FORMS, s.forms),
    submissions: merge(SEED_SUBMISSIONS, s.submissions),
    events: merge(SEED_EVENTS, s.events),
    registrations: merge(SEED_REGISTRATIONS, s.registrations),
    content: merge([...SEED_CONTENT, ...SEED_CONTENT_MORE], s.content),
    connections: [...SEED_CONNECTIONS.map((c) =>
      s.connections.find((x) => x.adapterId === c.adapterId) ?? c),
    ...s.connections.filter((x) => !SEED_CONNECTIONS.some((c) =>
      c.adapterId === x.adapterId))],
    history: [...SEED_HISTORY, ...s.history],
  };
}
