import type { AuditAddition } from "../demo/audit-state";
import type { DemoData } from "../demo/data/types";
import type { Action, DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { directWith } from "../messages/model";
import { nextChatId } from "../demo/messages-state";
import { holderOf, ownerSpec, stakeOf, type Stake } from "./owners";
import type { ItemModel } from "./types";
import { nameOf } from "./util";

/**
 * The next logical steps on an item: ask, remind, escalate, message,
 * add a note. Each one is a prepared draft the person can send as it
 * is (the system knows who, what and since when), goes through the
 * in-app messages (no phone, no email) and writes one line in the
 * trail, so the item's history shows it.
 */

export type StepKind = "ask" | "remind" | "escalate" | "message" | "note";

export const STEP_WORD: Record<StepKind, { button: string; send: string;
  past: string; action: string }> = {
  ask: { button: "Ask", send: "Send the question", past: "asked",
    action: "item.asked" },
  remind: { button: "Remind", send: "Send the reminder",
    past: "sent a reminder to", action: "item.reminded" },
  escalate: { button: "Escalate", send: "Send to the next level",
    past: "escalated this to", action: "item.escalated" },
  message: { button: "Message", send: "Send the message",
    past: "messaged", action: "item.messaged" },
  note: { button: "Add a note", send: "Save the note", past: "added a note",
    action: "item.noted" },
};

export interface Draft {
  kind: StepKind;
  /** Recipient ids that make sense, the best first. */
  to: string[];
  text: string;
}

const days = (m: ItemModel, asOf: string): number | null => {
  if (m.since === null) return null;
  const t = (x: string): number => Date.UTC(Number(x.slice(0, 4)),
    Number(x.slice(5, 7)) - 1, Number(x.slice(8, 10)));
  return Math.round((t(asOf) - t(m.since.iso)) / 86400000);
};

/** Who owns the item now: a named person, or the role's holder. */
export function ownerOfItem(d: DemoData, m: ItemModel): string | null {
  return m.ownerId ?? holderOf(d, ownerSpec(d, m.ownerKey).owner,
    m.personId);
}

/** The person one level up from the viewer, or null at the top. */
export function levelUp(d: DemoData, s: DemoState, m: ItemModel)
  : string | null {
  const p = d.people.personas();
  if (s.role === "gm") return null;
  if (s.role === "hr") return p.gmId;
  return holderOf(d, "hr", m.personId) ?? p.hrId;
}

const uniq = (ids: (string | null)[], me: string): string[] =>
  [...new Set(ids.filter((x): x is string => x !== null && x !== me))];

/** The prepared draft for one kind of step. */
export function draftFor(d: DemoData, s: DemoState, m: ItemModel,
  kind: StepKind): Draft {
  const me = personFor(d, s.role);
  const owner = ownerOfItem(d, m);
  const n = days(m, d.people.asOf);
  const since = m.since === null ? "" : n !== null && n > 0
    ? ` It has been open ${n} day${n === 1 ? "" : "s"}.` : "";
  const to = kind === "escalate" ? uniq([levelUp(d, s, m)], me)
    : kind === "message" ? uniq([m.personId, owner], me)
      : kind === "note" ? [] : uniq([owner, m.personId, levelUp(d, s, m)],
        me);
  const text = {
    ask: `Can you tell me where this stands: ${m.title}?${since}`,
    remind: `Reminder: ${m.title}.${since} Please take a look today.`,
    escalate: `Escalating: ${m.title}.${since} Could you step in?`,
    message: `About ${m.title}: `,
    note: "",
  }[kind];
  return { kind, to, text };
}

/** Which steps the viewer is offered, in order. */
export function stepsFor(d: DemoData, s: DemoState, m: ItemModel)
  : StepKind[] {
  if (s.readOnly) return [];
  const out: StepKind[] = [];
  const open = m.state === "open";
  if (open && draftFor(d, s, m, "ask").to.length > 0) out.push("ask");
  const owner = ownerOfItem(d, m);
  const mine = stakeOf(ownerSpec(d, m.ownerKey), s.role, owner,
    personFor(d, s.role)) === "acts";
  if (open && !mine && owner !== null) out.push("remind");
  if (open && levelUp(d, s, m) !== null) out.push("escalate");
  if (m.personId !== null && m.personId !== personFor(d, s.role)) {
    out.push("message");
  }
  out.push("note");
  return out;
}

/**
 * The one-tap suggestion: when the item is somebody else's and still
 * open, the prepared reminder to the one who owns it. Null when the
 * viewer acts on it, or it is done.
 */
export function suggestion(d: DemoData, s: DemoState, m: ItemModel)
  : { stake: Stake; draft: Draft; to: string } | null {
  if (s.readOnly || m.state !== "open") return null;
  const me = personFor(d, s.role);
  const owner = ownerOfItem(d, m);
  const stake = stakeOf(ownerSpec(d, m.ownerKey), s.role, owner, me);
  if (stake === "acts" || owner === null || owner === me) return null;
  const draft = draftFor(d, s, m, "remind");
  return { stake, draft, to: owner };
}

/** The trail entry for a step on an item (kept by the item's id). */
export function stepAudit(d: DemoData, s: DemoState, m: ItemModel,
  kind: StepKind, to: string | null, text: string): AuditAddition {
  const who = nameOf(d, personFor(d, s.role));
  const w = STEP_WORD[kind];
  const target = to === null ? "" : ` ${nameOf(d, to)}`;
  const body = text.trim() === "" ? "" : `: ${text.trim()}`;
  return { action: w.action, area: "people", on: d.people.asOf,
    actorId: personFor(d, s.role),
    subject: { kind: "item", id: m.id, label: m.title, type: m.type,
      ...(m.personId === null ? {} : { personId: m.personId }) },
    summary: `${who} ${w.past}${target} on ${m.title}${body}` };
}

/**
 * Actions that send `text` to `to` in the in-app messages (a new
 * direct chat when there is none) and note it in the trail.
 */
export function sendStep(d: DemoData, s: DemoState, m: ItemModel,
  kind: StepKind, to: string | null, text: string): Action[] {
  const me = personFor(d, s.role);
  const out: Action[] = [];
  if (to !== null && text.trim() !== "") {
    let id = directWith(d, s, to)?.id ?? null;
    let n = s;
    if (id === null) {
      id = nextChatId(s, "c");
      out.push({ type: "chat-start", conv: { id, kind: "direct",
        title: null, memberIds: [me, to], posterIds: [me, to],
        pinned: false } });
      n = { ...s, nextChat: s.nextChat + 1 };
    }
    out.push({ type: "chat-send", message: { id: nextChatId(n, "m"),
      conversationId: id, fromId: me, at: d.messages.now,
      text: text.trim(), files: [], refs: [], replyToId: null,
      audience: null, poll: null, pinned: false } });
  }
  out.push({ type: "audit-append",
    entry: stepAudit(d, s, m, kind, to, text) });
  return out;
}
