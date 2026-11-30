import { docRefHref } from "../docs/href";
import type { HomeNotification } from "../demo/data/home-types";
import type {
  ChatMessage,
  ChatRef,
  Conversation,
  Presence,
} from "../demo/data/messages-types";
import type { DemoData } from "../demo/data/types";
import { chatKey } from "../demo/messages-state";
import { hrefOf, parseHash } from "../demo/route";
import type { DemoState } from "../demo/state";
import { canSeePay, personFor } from "../demo/time-off";
import { mayOpen } from "../nav/registry";
import { seatOf } from "../nav/seats";
import { crossConvs, crossMessages, nameOf } from "./cross";
import { isGroupId } from "../entities/directory";

/**
 * Messages (in-app chat) as the screens read them: the seeded chats
 * with the demo's own messages, reads, acknowledgements and votes laid
 * over them. Every function takes the viewer: a conversation the
 * viewer is not in does not exist for them (the IT manager and admins
 * included), and an announcement reaches its audience only.
 */

type S = DemoState;

export const meOf = (d: DemoData, s: S): string => personFor(d, s.role);

/** Every conversation, seeded and started in the demo. */
const everyConv = (d: DemoData, s: S): Conversation[] =>
  [...d.messages.seed().conversations, ...crossConvs(d, s),
    ...s.chatConvs];

/** Every message, seeded (and across entities) then sent. */
const allMsgs = (d: DemoData, s: S): ChatMessage[] =>
  [...d.messages.seed().messages, ...crossMessages(d, s), ...s.chatSent];

/** The conversation, only when the viewer is in it. */
export function convFor(d: DemoData, s: S, id: string)
  : Conversation | null {
  const me = meOf(d, s);
  return everyConv(d, s).find((x) => x.id === id &&
    x.memberIds.includes(me)) ?? null;
}

/** A conversation's messages, oldest first, for one viewer. */
export function messagesIn(d: DemoData, s: S, convId: string,
  viewer: string = meOf(d, s)): ChatMessage[] {
  const conv = everyConv(d, s).find((x) => x.id === convId);
  if (conv === undefined || !conv.memberIds.includes(viewer)) return [];
  // The writer and the channel's posters (HR, the GM) see every
  // announcement; anyone else only those for their audience.
  return allMsgs(d, s).filter((m) =>
    m.conversationId === convId && (m.fromId === viewer ||
      conv.posterIds.includes(viewer) ||
      d.messages.inAudience(m.audience, viewer)));
}

/** The last message a person has read here (session, else seeded). */
function lastRead(d: DemoData, s: S, convId: string, person: string)
  : string | null {
  return s.chatReads[chatKey(person, convId)] ??
    d.messages.seed().reads[convId]?.[person] ?? null;
}

/** Index in the full thread (every audience) up to which a person has
 * read; -1 when nothing. */
function readUpTo(d: DemoData, s: S, convId: string, person: string)
  : number {
  const all = allMsgs(d, s).filter((m) => m.conversationId === convId);
  const id = lastRead(d, s, convId, person);
  return id === null ? -1 : all.findIndex((m) => m.id === id);
}

const position = (d: DemoData, s: S, m: ChatMessage): number =>
  allMsgs(d, s).filter((x) =>
    x.conversationId === m.conversationId).findIndex((x) => x.id === m.id);

export const hasRead = (d: DemoData, s: S, m: ChatMessage,
  person: string): boolean => m.fromId === person ||
  readUpTo(d, s, m.conversationId, person) >= position(d, s, m);

/** Messages from others the viewer has not read yet. */
export function unreadIn(d: DemoData, s: S, convId: string): ChatMessage[] {
  const me = meOf(d, s);
  return messagesIn(d, s, convId).filter((m) => !hasRead(d, s, m, me));
}

export interface ConvRow {
  conv: Conversation;
  title: string;
  /** The other person of a direct chat, else null. */
  otherId: string | null;
  last: ChatMessage | null;
  unread: number;
  canPost: boolean;
}

export function titleOf(d: DemoData, s: S, c: Conversation): string {
  if (c.title !== null) return c.title;
  const me = meOf(d, s);
  return c.memberIds.filter((x) => x !== me).map((x) =>
    nameOf(d, x)).join(", ");
}

/** The viewer's conversations: pinned first, then the latest. */
export function conversationRows(d: DemoData, s: S): ConvRow[] {
  const me = meOf(d, s);
  const order = allMsgs(d, s);
  const rank = (m: ChatMessage | null): string => m === null ? "" :
    `${m.at}|${String(order.indexOf(m)).padStart(5, "0")}`;
  return everyConv(d, s).filter((c) => c.memberIds.includes(me))
    .map((conv): ConvRow => {
      const msgs = messagesIn(d, s, conv.id);
      const other = conv.kind === "direct"
        ? conv.memberIds.find((x) => x !== me) ?? null : null;
      return { conv, title: titleOf(d, s, conv), otherId: other,
        last: msgs.at(-1) ?? null, unread: unreadIn(d, s, conv.id).length,
        canPost: conv.posterIds.includes(me) };
    }).sort((a, b) => Number(b.conv.pinned) - Number(a.conv.pinned) ||
      rank(b.last).localeCompare(rank(a.last)));
}

export const totalUnread = (d: DemoData, s: S): number =>
  conversationRows(d, s).reduce((n, r) => n + r.unread, 0);

/** The viewer's direct chat with a person, if there is one. */
export function directWith(d: DemoData, s: S, personId: string)
  : Conversation | null {
  const me = meOf(d, s);
  return everyConv(d, s).find((c) => c.kind === "direct" &&
    c.memberIds.length === 2 && c.memberIds.includes(me) &&
    c.memberIds.includes(personId)) ?? null;
}

/** Search: the title, the members' names and the words said. */
export function matchesRow(d: DemoData, s: S, r: ConvRow, q: string)
  : boolean {
  const words = q.trim().toLowerCase();
  if (words === "") return true;
  const hay = [r.title, ...r.conv.memberIds.map((x) =>
    nameOf(d, x)), ...messagesIn(d, s, r.conv.id).map((m) =>
    m.text)].join(" ").toLowerCase();
  return words.split(/\s+/).every((w) => hay.includes(w));
}

export type Receipt = "Sent" | "Delivered" | "Seen";

/**
 * A message's receipt, from state alone (no timers): Seen once every
 * other member has read it; Delivered when it has reached someone who
 * is in today or has the chat open since; Sent until then.
 */
export function receiptOf(d: DemoData, s: S, m: ChatMessage): Receipt {
  const conv = everyConv(d, s).find((x) => x.id === m.conversationId);
  const others = (conv?.memberIds ?? []).filter((x) => x !== m.fromId);
  if (others.length > 0 && others.every((x) => hasRead(d, s, m, x))) {
    return "Seen";
  }
  // Across entities there is no presence word: it reached them.
  return others.some((x) => isGroupId(x) ||
    d.messages.presence(x) === "in" ||
    readUpTo(d, s, m.conversationId, x) >= 0) ? "Delivered" : "Sent";
}

/** Who read a group message or an announcement: n of the audience. */
export function seenBy(d: DemoData, s: S, m: ChatMessage)
  : { seen: number; of: number } {
  const conv = everyConv(d, s).find((x) => x.id === m.conversationId);
  const reach = (m.audience === null ? conv?.memberIds ?? []
    : d.messages.audienceOf(m.audience)).filter((x) => x !== m.fromId);
  return { seen: reach.filter((x) => hasRead(d, s, m, x)).length,
    of: reach.length };
}

export function acksOf(d: DemoData, s: S, m: ChatMessage): string[] {
  const seeded = d.messages.seed().acks[m.id] ?? [];
  const here = Object.keys(s.chatAcks).filter((k) =>
    k.endsWith(`|${m.id}`)).map((k) => k.split("|")[0] ?? "");
  return [...new Set([...seeded, ...here])];
}

export interface PollRow {
  id: string;
  label: string;
  votes: number;
  mine: boolean;
}

/** The poll with the demo's votes: a person's latest choice counts. */
export function pollOf(d: DemoData, s: S, m: ChatMessage)
  : PollRow[] | null {
  if (m.poll === null) return null;
  const me = meOf(d, s);
  const choice = new Map<string, string>();
  for (const o of m.poll.options) {
    for (const v of o.voterIds) choice.set(v, o.id);
  }
  for (const [k, v] of Object.entries(s.chatVotes)) {
    const [who = "", msg] = k.split("|");
    if (msg === m.id) choice.set(who, v);
  }
  return m.poll.options.map((o) => ({ id: o.id, label: o.label,
    votes: [...choice.values()].filter((x) => x === o.id).length,
    mine: choice.get(me) === o.id }));
}

/** Where a reference opens for this viewer, or null (plain chip). */
export function refHref(d: DemoData, s: S, r: ChatRef): string | null {
  const me = meOf(d, s);
  const staff = s.role === "manager" || s.role === "employee";
  const company = s.role === "hr" || s.role === "gm";
  const href = ((): string | null => {
    switch (r.kind) {
      case "request": {
        const t = d.requests.tickets().find((x) => x.id === r.id);
        if (t === undefined) return null;
        if (company) return hrefOf("people", "requests", "helpdesk", r.id);
        return t.employeeId === me ? hrefOf("me", "hr-requests", r.id)
          : null;
      }
      case "payslip-line": return canSeePay(d, s, r.id)
        ? hrefOf("people", r.id, "payslip") : null;
      case "document": return r.id.includes("/") ? docRefHref(r.id)
        : staff && r.id === me
        ? hrefOf("me", "documents") : company
          ? hrefOf("people", r.id) : null;
      case "leave": return hrefOf("time-off");
      case "holiday": return staff ? hrefOf("me", "calendar")
        : hrefOf("setup", "rules", "holidays");
      case "task": return hrefOf("home");
    }
  })();
  if (href === null) return null;
  return mayOpen(seatOf(s), parseHash(href)) ? href : null;
}

/** The bell: one note per conversation with something unread. */
export function messageNotes(d: DemoData, s: S)
  : (HomeNotification & { href: string })[] {
  const me = meOf(d, s);
  return conversationRows(d, s).filter((r) => r.unread > 0 &&
    r.last !== null).map((r) => {
    const last = unreadIn(d, s, r.conv.id).at(-1) ?? r.last!;
    const from = nameOf(d, last.fromId);
    const iso = last.at.slice(0, 10);
    const day = d.messages.dayText(last.at);
    return { id: `chat:${r.conv.id}:${last.id}`, assigneeId: me,
      createdOn: { iso, display: day }, agoText: day, level: "info",
      title: r.conv.kind === "direct" ? `New message from ${from}`
        : `New in ${r.title}`,
      body: `${r.conv.kind === "direct" ? "" : `${from}: `}${last.text}`,
      read: false, source: { kind: "message", id: r.conv.id },
      target: `messages/${r.conv.id}`, href: hrefOf("messages", r.conv.id) };
  });
}

export const PRESENCE_WORD: Record<Exclude<Presence, null>, string> = {
  in: "In", out: "Out", leave: "On leave" };

/** "09:48", from a demo time. */
export const timeOf = (at: string): string => at.slice(11, 16);
