import type { ChatMessage, Conversation } from "../demo/data/messages-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import {
  entityOfPerson,
  groupPerson,
  personName,
} from "../entities/directory";
import { MAIN_ENTITY } from "../entities/types";
import { mayReachGroupPerson } from "../entities/directory";

/**
 * Chats across the entities of the group, only while Group view is
 * on: the people helpers every Messages screen shares (so nothing
 * calls data.employee with a group id, which throws) and the one
 * inbound chat of the demo, derived here, never stored. While the
 * group is off none of this adds anything.
 */
type S = DemoState;

export const CROSS_CONV = "chat-x-1";
const today = (d: DemoData): string => d.messages.now.slice(0, 10);

export const nameOf = (d: DemoData, id: string): string =>
  personName(d, id, "en");

/** "Rania" for a short line. */
export const firstNameOf = (d: DemoData, id: string): string =>
  nameOf(d, id).split(" ")[0] ?? "";

/** The entity's name beside a person, or null: Group view off, or the
 * bank's own person in a chat that stays inside the bank. */
export function entityTag(d: DemoData, s: S, id: string,
  spans = false): string | null {
  if (!s.entities.groupView) return null;
  if (!mayReachGroupPerson(s, id, today(d))) return null;
  const e = entityOfPerson(s.entities, id, today(d));
  if (e === undefined || (e.id === MAIN_ENTITY && !spans)) return null;
  return e.name.en;
}

/** Whether a chat has someone from outside the bank in it. */
export const spansEntities = (d: DemoData, s: S, c: Conversation)
  : boolean => s.entities.groupView && c.memberIds.some((x) =>
  entityOfPerson(s.entities, x, today(d))?.id !== MAIN_ENTITY);

/** The job of a group person, else null (the bank's come from People). */
export const groupJob = (id: string): string | null =>
  groupPerson(id)?.job.en ?? null;

export function crossConvs(d: DemoData, s: S): Conversation[] {
  if (!s.entities.groupView) return [];
  if (!mayReachGroupPerson(s, "grp-001", today(d))) return [];
  const members = [personFor(d, "hr"), personFor(d, "gm"), "grp-001"];
  return [{ id: CROSS_CONV, kind: "group",
    title: "Handover with the sister company", memberIds: members,
    posterIds: members, pinned: false }];
}

export function crossMessages(d: DemoData, s: S): ChatMessage[] {
  if (!s.entities.groupView) return [];
  if (!mayReachGroupPerson(s, "grp-001", today(d))) return [];
  return [{ id: "chat-x-m-0", conversationId: CROSS_CONV,
    fromId: "grp-001", at: `${today(d)}T08:20`,
    text: "Hello both. My team is ready to share the engineering " +
      "handover plan for Q4. Which day suits you to talk it through?",
    files: [], replyToId: null, refs: [], audience: null, poll: null,
    pinned: false }];
}

/** The entity (or entities) outside the bank a chat reaches, for the
 * list; null when Group view is off or the chat stays in the bank. */
export function convTag(d: DemoData, s: S, c: Conversation, me: string)
  : string | null {
  if (!s.entities.groupView) return null;
  const names = new Set<string>();
  for (const x of c.memberIds.filter((y) => y !== me)) {
    const t = entityTag(d, s, x);  // null when the seat may not see x
    if (t !== null) names.add(t);
  }
  return names.size === 0 ? null : [...names].join(", ");
}
