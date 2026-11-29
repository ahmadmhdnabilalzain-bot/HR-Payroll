import {
  audienceOf,
  chatDayText,
  chatSeed,
  inAudience,
  MESSAGES_NOW,
  MESSAGES_PRIVACY,
  presenceOf,
  type DemoCompany,
} from "@payroll/demo-data";
import type { MessagesData } from "./messages-types";

/** The view of the seeded messages. Imported only by adapter.ts. */
export function adaptMessages(c: DemoCompany): MessagesData {
  const seed = chatSeed(c);
  const presence = new Map(c.employees.map((e) =>
    [e.id, presenceOf(c, e.id)]));
  return { now: MESSAGES_NOW, privacy: MESSAGES_PRIVACY,
    seed: () => seed, presence: (id) => presence.get(id) ?? null,
    inAudience: (a, id) => inAudience(c, a, id),
    audienceOf: (a) => audienceOf(c, a), dayText: chatDayText };
}
