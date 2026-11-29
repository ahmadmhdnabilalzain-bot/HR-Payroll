import { AS_OF } from "./calendar";
import { shortDateText } from "./wp3";
import type { DemoCompany, DemoEmployee } from "./types";
import { homeRolePersonas, type HomeRole } from "./wp10";
import { holidays } from "./wpd-templates";
import { helpTickets } from "./wpe-requests";
import { deptLabel, salaryFile } from "./workforce";

/**
 * WPE messages: staff talk to each other in the app, not by email.
 * FICTIONAL conversations between the FICTIONAL staff, at fixed demo
 * clock times on the demo's today and the day before; no randomness.
 * Direct and small group chats are private to their members: no
 * selector here returns a conversation to someone outside it, the IT
 * manager and admins included. The Announcements channel reaches each
 * person only through an announcement's audience.
 */

/** The demo's clock for messages: 10:30 on the demo's today. */
export const MESSAGES_NOW = `${AS_OF}T10:30`;

export const MESSAGES_PRIVACY = "Private chats are visible only to the " +
  "people in them. IT and admins cannot read them.";

export type ChatKind = "direct" | "group" | "team" | "announcements";

/** What a message can point at; the screens open it. */
export type ChatRefKind = "request" | "task" | "payslip-line" | "leave" |
  "document" | "holiday";

export interface ChatRef {
  kind: ChatRefKind;
  /** The item: a ticket id, a person id (payslip, documents)... */
  id: string;
  label: string;
}

/** A sample attachment: a name and a size, no file behind it. */
export interface ChatFile {
  name: string;
  type: "PDF" | "Image" | "Sheet";
  sizeText: string;
}

export interface ChatPollOption {
  id: string;
  label: string;
  /** Who chose it before the demo starts. */
  voterIds: string[];
}

export interface ChatPoll {
  question: string;
  options: ChatPollOption[];
}

/** Who an announcement is for. */
export interface ChatAudience {
  kind: "all" | "department" | "branch";
  /** The department or branch id; null for everyone. */
  id: string | null;
  label: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  fromId: string;
  /** Local demo time, `YYYY-MM-DDTHH:MM` (Gulf time). */
  at: string;
  text: string;
  files: ChatFile[];
  replyToId: string | null;
  refs: ChatRef[];
  /** Announcements only: who it is for, a poll, pinned. */
  audience: ChatAudience | null;
  poll: ChatPoll | null;
  pinned: boolean;
}

export interface Conversation {
  id: string;
  kind: ChatKind;
  /** Groups and channels have a title; direct chats are named after
   * the other person on screen. */
  title: string | null;
  memberIds: string[];
  /** Who may write: everyone in it, except Announcements (HR, GM). */
  posterIds: string[];
  pinned: boolean;
}

export interface ChatSeed {
  conversations: Conversation[];
  messages: ChatMessage[];
  /** Conversation id to person id to the last message they read. */
  reads: Record<string, Record<string, string>>;
  /** Announcement id to the people who acknowledged it. */
  acks: Record<string, string[]>;
}

/** Where a person is now, from today's attendance; null: no record. */
export type Presence = "in" | "out" | "leave" | null;

const ANNOUNCE = "ch-announcements";

const ids = (c: DemoCompany): Record<HomeRole, string> =>
  Object.fromEntries(homeRolePersonas(c).map((p) => [p.role,
    p.employeeId])) as Record<HomeRole, string>;

const byJob = (c: DemoCompany, job: string): DemoEmployee => {
  const e = c.employees.find((x) => x.jobKey === job);
  if (e === undefined) throw new Error(`DEMO_NO_JOB: ${job}`);
  return e;
};

const employed = (c: DemoCompany): DemoEmployee[] =>
  c.employees.filter((e) => !e.cases.includes("leaver"));

const first = (e: DemoEmployee): string => e.fullName.split(" ")[0] ?? "";

const yesterday = "2026-10-26";

type Say = [from: string, time: string, text: string,
  extra?: Partial<Pick<ChatMessage, "files" | "replyToId" | "refs">>];

function thread(conversationId: string, say: Say[]): ChatMessage[] {
  return say.map(([fromId, at, text, extra], i) => ({
    id: `${conversationId}-${String(i + 1)}`, conversationId, fromId, at,
    text, files: extra?.files ?? [], replyToId: extra?.replyToId ?? null,
    refs: extra?.refs ?? [], audience: null, poll: null, pinned: false }));
}

const dm = (id: string, a: string, b: string): Conversation => ({ id,
  kind: "direct", title: null, memberIds: [a, b], posterIds: [a, b],
  pinned: false });

/** Every member read to the end, except the ones named. */
function readUpTo(conv: Conversation, msgs: ChatMessage[],
  except: Record<string, string> = {}): Record<string, string> {
  const own = msgs.filter((m) => m.conversationId === conv.id);
  const last = own.at(-1)?.id ?? "";
  return Object.fromEntries(conv.memberIds.map((p) =>
    [p, except[p] ?? last]));
}

/** The seeded conversations: the same on every call. */
export function chatSeed(c: DemoCompany): ChatSeed {
  const p = ids(c);
  const { hr, gm, manager, employee, it } = p;
  const officer = byJob(c, "hr-officer").id;
  const finance = byJob(c, "finance-manager").id;
  const engineer = byJob(c, "systems-engineer").id;
  const jose = c.employees.find((e) => e.id === employee)!;
  const arjun = c.employees.find((e) => e.id === manager)!;
  const ops = employed(c).filter((e) =>
    e.departmentId === arjun.departmentId).map((e) => e.id);
  const doc = c.documents.find((d) => d.employeeId === employee) ??
    c.documents[0];
  const docText = doc === undefined ? "document"
    : doc.kind.replace(/-/g, " ");
  const bankAsk = helpTickets(c).find((t) => t.category === "Bank details");
  const asker = c.employees.find((e) => e.id === bankAsk?.employeeId);

  const shift = dm("dm-shift", manager, employee);
  const paper = dm("dm-document", hr, employee);
  const night = dm("dm-it", it, engineer);
  const payGroup: Conversation = { id: "grp-pay-run", kind: "group",
    title: "October pay run", memberIds: [hr, officer, finance],
    posterIds: [hr, officer, finance], pinned: false };
  const team: Conversation = { id: "ch-team", kind: "team",
    title: "Operations team", memberIds: ops, posterIds: ops,
    pinned: false };
  const all = employed(c).map((e) => e.id);
  const announce: Conversation = { id: ANNOUNCE, kind: "announcements",
    title: "Announcements", memberIds: all, posterIds: [hr, gm],
    pinned: true };

  const messages: ChatMessage[] = [
    ...thread(shift.id, [
      [employee, `${yesterday}T16:40`, `Hi ${first(arjun)}, could I swap ` +
        "Thursday's late shift with Rafiq? He has agreed. I have a " +
        "family visit that evening."],
      [manager, `${yesterday}T17:05`, "Yes, that works for the desk. " +
        "Put the swap in and I will sign it off.",
      { replyToId: "dm-shift-1" }],
      [employee, `${yesterday}T17:12`, "Thank you. Also, is last week's " +
        "overtime on this month's payslip?"],
      [manager, `${AS_OF}T08:20`, "It is, under overtime. Open the line " +
        "below if anything looks off.",
      { refs: [{ kind: "payslip-line", id: employee,
        label: "Overtime, October payslip" }] }],
      [employee, `${AS_OF}T09:48`, "Found it, all clear. I will send " +
        "the swap request this afternoon."],
    ]),
    ...thread(paper.id, [
      [hr, `${yesterday}T11:02`, `Hello ${first(jose)}, your ${docText} ` +
        "needs renewing soon. Could you send a clear copy of the " +
        "current one?",
      { refs: [{ kind: "document", id: employee,
        label: `Your ${docText}` }] }],
      [employee, `${yesterday}T13:30`, "Here it is. Is a phone photo " +
        "fine for both pages?",
      { files: [{ name: `${docText} copy.pdf`, type: "PDF",
        sizeText: "PDF, 412 KB" }] }],
      [hr, `${AS_OF}T09:15`, "That copy is clear, thank you. We have " +
        "started the renewal; no need to visit the office.",
      { replyToId: "dm-document-2" }],
    ]),
    ...thread(night.id, [
      [it, `${yesterday}T15:10`, "The upgrade window is tonight from " +
        "22:00. Can you take the database step?"],
      [engineer, `${yesterday}T15:26`, "Yes. I will post when the " +
        "backups are checked."],
      [engineer, `${AS_OF}T01:12`, "Done. Backups checked, all " +
        "services back up at 00:58."],
      [it, `${AS_OF}T08:05`, "Great work, thank you."],
    ]),
    ...thread(payGroup.id, [
      [officer, `${yesterday}T10:15`, "Two bank details are still open " +
        "on the run." + (asker === undefined ? "" : ` ${first(asker)} ` +
        "has a request in about a new bank."),
      { refs: bankAsk === undefined ? [] : [{ kind: "request",
        id: bankAsk.id, label: bankAsk.subject }] }],
      [finance, `${yesterday}T10:40`,
        `Thanks. I will check the ${salaryFile()} once both are fixed.`,
      { files: [{ name: "Bank file checklist.xlsx", type: "Sheet",
        sizeText: "Sheet, 38 KB" }] }],
      [hr, `${AS_OF}T09:30`, "I am on the second one this morning. " +
        "Then it goes to the GM.", { replyToId: "grp-pay-run-1" }],
    ]),
    ...thread(team.id, [
      [manager, `${yesterday}T12:00`, "Team lunch on Thursday after " +
        "the cut-off, AED 45 a head, the company covers the rest. " +
        "Who is in?"],
      [ops[2] ?? manager, `${yesterday}T12:14`, "Count me in."],
      [employee, `${yesterday}T12:20`, "Me too, thank you."],
      [manager, `${AS_OF}T08:40`, "Reminder: the payments desk opens " +
        "at 08:00 sharp this week."],
    ]),
    ...announcements(c, hr, gm),
  ];
  const conversations = [announce, shift, paper, payGroup, team, night];
  const reads: ChatSeed["reads"] = {
    [shift.id]: readUpTo(shift, messages, { [manager]: "dm-shift-4" }),
    [paper.id]: readUpTo(paper, messages, { [employee]: "dm-document-2" }),
    [night.id]: readUpTo(night, messages),
    [payGroup.id]: readUpTo(payGroup, messages,
      { [finance]: "grp-pay-run-2" }),
    [team.id]: readUpTo(team, messages, { [employee]: "ch-team-3",
      [manager]: "ch-team-4" }),
    [announce.id]: announcementReads(c, all, hr, gm),
  };
  const acks = { "ann-holiday": all.filter((x, i) =>
    x === hr || x === gm || (i % 3 === 0 && x !== employee &&
      x !== manager && x !== it)) };
  return { conversations, messages, reads, acks };
}

function announcements(c: DemoCompany, hr: string, gm: string)
  : ChatMessage[] {
  const next = holidays(c).filter((h) => h.state === "upcoming")
    .slice(0, 2);
  const lines = next.map((h) => `${h.name}: ${h.display.dates}` +
    ` (${h.display.workingDays.toLowerCase()})`).join(". ");
  const retail = c.departments.find((d) => d.code === "retail")!;
  const base = { conversationId: ANNOUNCE, files: [], replyToId: null,
    refs: [] as ChatRef[] };
  const all: ChatAudience = { kind: "all", id: null, label: "Everyone" };
  const out: ChatMessage[] = [
    { ...base, id: "ann-holiday", fromId: gm, at: `${yesterday}T09:00`,
      text: `Holiday schedule for the rest of the year. ${lines}. ` +
        "Sample dates: the final dates follow the official " +
        "announcement. Please acknowledge that you have read this.",
      refs: next.map((h): ChatRef => ({ kind: "holiday", id: h.id,
        label: h.name })), audience: all, poll: null, pinned: true },
    { ...base, id: "ann-branches", fromId: hr, at: `${yesterday}T14:30`,
      text: "Branch teams: on the National Day eve the branches close " +
        "at 13:00. The roster has the cover shifts.",
      audience: { kind: "department", id: retail.id,
        label: deptLabel("retail") }, poll: null, pinned: false },
    { ...base, id: "ann-poll", fromId: hr, at: `${AS_OF}T08:00`,
      text: "Year-end gathering: which evening suits you best?",
      audience: all, pinned: false, poll: { question: "Which evening " +
        "suits you best?", options: [
        { id: "a", label: "Wednesday 16 December", voterIds: [] },
        { id: "b", label: "Thursday 17 December", voterIds: [] },
        { id: "c", label: "Monday 21 December", voterIds: [] }] } },
  ];
  return out.map((m) => m.poll === null ? m : { ...m, poll: { ...m.poll,
    options: m.poll.options.map((o, k) => ({ ...o,
      voterIds: employed(c).filter((_e, i) => i % 4 === k &&
        i % 2 === 0).map((e) => e.id) })) } });
}

/** Most of the company has read the holiday note; fewer the rest. */
function announcementReads(c: DemoCompany, all: string[], hr: string,
  gm: string): Record<string, string> {
  const p = ids(c);
  const out: Record<string, string> = {};
  all.forEach((x, i) => {
    if (x === hr || x === gm) out[x] = "ann-poll";
    else if (x === p.employee || x === p.manager || x === p.it) return;
    else if (i % 3 === 0) out[x] = "ann-branches";
    else if (i % 3 === 1) out[x] = "ann-holiday";
  });
  return out;
}

/** In, out or on leave at the demo's clock, where attendance has it. */
export function presenceOf(c: DemoCompany, employeeId: string): Presence {
  const day = c.attendance.find((a) => a.employeeId === employeeId &&
    a.date === AS_OF);
  if (day === undefined) return null;
  if (day.status === "leave") return "leave";
  if (day.status !== "present") return "out";
  const t = (day.clockIn ?? "").slice(11, 16);
  return t !== "" && t <= MESSAGES_NOW.slice(11) ? "in" : "out";
}

/** An announcement reaches a person when they are in its audience. */
export function inAudience(c: DemoCompany, a: ChatAudience | null,
  personId: string): boolean {
  if (a === null || a.kind === "all") return true;
  const e = c.employees.find((x) => x.id === personId);
  if (e === undefined) return false;
  return a.kind === "department" ? e.departmentId === a.id
    : e.location === a.id;
}

/** Everyone an audience reaches (employed people only). */
export function audienceOf(c: DemoCompany, a: ChatAudience | null)
  : string[] {
  return employed(c).filter((e) => inAudience(c, a, e.id))
    .map((e) => e.id);
}

/** The conversations a person is in. Never anyone else's. */
export function conversationsFor(c: DemoCompany, personId: string)
  : Conversation[] {
  return chatSeed(c).conversations.filter((x) =>
    x.memberIds.includes(personId));
}

/** A conversation's messages for one viewer: none if not a member;
 * announcements only where the viewer is in the audience, or wrote
 * it, or posts in the channel (HR and the GM see every announcement). */
export function messagesFor(c: DemoCompany, conversationId: string,
  personId: string): ChatMessage[] {
  const seed = chatSeed(c);
  const conv = seed.conversations.find((x) => x.id === conversationId);
  if (conv === undefined || !conv.memberIds.includes(personId)) return [];
  return seed.messages.filter((m) => m.conversationId === conversationId &&
    (m.fromId === personId || conv.posterIds.includes(personId) ||
      inAudience(c, m.audience, personId)));
}

/** Short day words for a message time: "Today", "Yesterday" or a date. */
export function chatDayText(at: string): string {
  const d = at.slice(0, 10);
  return d === AS_OF ? "Today" : d === yesterday ? "Yesterday"
    : shortDateText(d);
}
