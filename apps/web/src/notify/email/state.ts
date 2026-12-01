import { demoMailbox, referenceOf } from "./channel";
import { DEFAULT_QUIET, HHMM, digestRelease, quietRelease, stamp,
  type Quiet } from "./quiet";
import { DIGEST_KIND, EMAIL_KINDS, isEssential, type EmailKind, type MailKind }
  from "./templates";

/**
 * E-mail notifications (PLT-007): the company setting, each person's
 * preferences and the append-only delivery log. Everything goes to the
 * Demo mailbox; nothing is sent to a real address. The log keeps the
 * template id and the parameter keys, never the body; the mailbox page
 * draws the message from the template and the parameter values.
 * Rules mirror packages/api/src/channels: setting off skips the mail
 * (company-disabled), a kind or person that is off skips it (channel-off,
 * no-opt-in), quiet hours hold it, and e-mail has no fallback channel.
 */
export interface Stamp {
  who: string;
  role: string;
  /** ISO demo day. */
  on: string;
}

export interface Pref {
  optIn: Partial<Record<EmailKind, boolean>>;
  /** In-app list per kind; on unless the person turned it off. */
  inApp: Partial<Record<EmailKind, boolean>>;
  /** "immediate" sends each notice; "daily" waits for the digest time. */
  digest: "immediate" | "daily";
  language: "en" | "ar";
  quiet: Quiet;
  /** Typed by the person; the directory address is used when null. */
  address: string | null;
}

export type DeliveryOutcome = "queued" | "delivered" | "failed" | "skipped";

export interface LogEntry {
  seq: number;
  reference: string;
  kind: MailKind;
  employeeId: string;
  to: string;
  state: DeliveryOutcome;
  /** "", or why: demo-unreachable, quiet-hours, digest, in-digest ... */
  reason: string;
  language: "en" | "ar";
  /** Parameter keys only; shown in the log. */
  paramKeys: string[];
  /** Values the template needs to draw the message (no money). */
  params: Record<string, string>;
  day: string;
  at: string;
  /** Local "YYYY-MM-DDTHH:MM" a held mail may go, else null. */
  holdUntil: string | null;
  test: boolean;
  /** Only e-mail is logged; chat has no connector yet. */
  channel: "email";
}

export interface NotifyEmailState {
  enabled: boolean;
  kinds: Record<EmailKind, boolean>;
  prefs: Record<string, Pref>;
  log: LogEntry[];
  nextSeq: number;
  /** Who changed what, newest first (append only). */
  changes: { who: string; role: string; on: string; what: string }[];
}

export interface NotifyEmailSlice {
  notifyEmail: NotifyEmailState;
}

export const NOTIFY_EMAIL_INITIAL: NotifyEmailSlice = { notifyEmail: {
  enabled: false,
  kinds: Object.fromEntries(EMAIL_KINDS.map((k) => [k, true])) as
    Record<EmailKind, boolean>,
  prefs: {}, log: [], nextSeq: 1, changes: [] } };

export interface SendItem {
  kind: EmailKind;
  employeeId: string;
  /** The directory address; the person's own address wins. */
  to: string;
  params: Record<string, string>;
  day: string;
  at: string;
}

export type PrefChange =
  | { t: "opt"; kind: EmailKind; on: boolean }
  | { t: "unsubscribe"; kind: EmailKind }
  | { t: "inApp"; kind: EmailKind; on: boolean }
  | { t: "digest"; digest: "immediate" | "daily" }
  | { t: "lang"; lang: "en" | "ar" }
  | { t: "quiet"; quiet: Quiet }
  | { t: "address"; address: string | null };

export type NotifyEmailAction =
  | { type: "notify-email-setting"; by: Stamp;
    change: { t: "enabled"; on: boolean }
      | { t: "kind"; kind: EmailKind; on: boolean } }
  | { type: "notify-email-pref"; by: Stamp; employeeId: string;
    change: PrefChange }
  | { type: "notify-email-test"; by: Stamp; item: SendItem }
  | { type: "notify-email-batch"; by: Stamp; items: SendItem[] }
  | { type: "notify-email-settle"; by: Stamp; day: string; at: string };

export const prefOf = (s: NotifyEmailState, id: string): Pref =>
  s.prefs[id] ?? { optIn: {}, inApp: {}, digest: "immediate",
    language: "en", quiet: DEFAULT_QUIET, address: null };

/** Whether the person's in-app list shows this kind (on by default). */
export const inAppOn = (p: Pref, k: EmailKind): boolean =>
  p.inApp[k] !== false;

const channel = demoMailbox();

/** Decide, prepare, send and read the status of one item (pure). */
function deliver(s: NotifyEmailState, it: SendItem, test: boolean,
  seq: number): LogEntry {
  const pref = prefOf(s, it.employeeId);
  const to = (pref.address ?? it.to).trim();
  const required = isEssential(it.kind);
  const base: LogEntry = { seq, reference: referenceOf(seq),
    kind: it.kind, employeeId: it.employeeId, to, state: "skipped",
    reason: "", language: pref.language,
    paramKeys: Object.keys(it.params), params: it.params, day: it.day,
    at: it.at, holdUntil: null, test, channel: "email" };
  const skip = (reason: string): LogEntry => ({ ...base, reason });
  if (!s.enabled) return skip("company-disabled");
  // A required kind is never switched off, company-wide or by a person.
  if (!test && !required && !s.kinds[it.kind]) return skip("channel-off");
  if (!test && !required && pref.optIn[it.kind] !== true) {
    return skip("no-opt-in");
  }
  if (to === "") return skip("no-address");
  const r = channel.prepare({ kind: it.kind, to, params: it.params,
    language: pref.language, seq });
  if (!r.ok) return skip(r.code);
  if (!test && !required && pref.digest === "daily") {
    return { ...base, state: "queued", reason: "digest",
      holdUntil: digestRelease(it.day, it.at) };
  }
  const hold = test || required ? null
    : quietRelease(it.day, it.at, pref.quiet);
  const sent = channel.send(r.prepared);
  if (hold !== null) return { ...base, state: "queued",
    reason: "quiet-hours", holdUntil: stamp(hold.day, hold.at) };
  const st = channel.status(sent, r.prepared);
  return { ...base, state: st.state === "queued" ? "queued" : st.state,
    reason: st.reason };
}

/**
 * Sends one digest mail per person with held notices that are due, and
 * marks those notices as sent inside it. Pure; the seq comes from state.
 */
function collect(s: NotifyEmailState, now: string): NotifyEmailState {
  if (!s.enabled) return s;
  const due = s.log.filter((e) => e.state === "queued" &&
    e.reason === "digest" && e.holdUntil !== null && e.holdUntil <= now);
  if (due.length === 0) return s;
  const day = now.slice(0, 10);
  const at = now.slice(11);
  let n = s.nextSeq;
  const made: LogEntry[] = [];
  const done = new Map<number, { state: DeliveryOutcome; reason: string }>();
  for (const id of [...new Set(due.map((e) => e.employeeId))]) {
    const mine = due.filter((e) => e.employeeId === id);
    const first = mine[0]!;
    const params = { name: first.params.name ?? "",
      count: String(mine.length), link: "#/notify-email/mailbox" };
    const seq = n++;
    const r = channel.prepare({ kind: DIGEST_KIND, to: first.to, params,
      language: first.language, seq });
    const out = r.ok
      ? channel.status(channel.send(r.prepared), r.prepared)
      : { state: "failed" as const, reason: r.code, reference: "" };
    const state: DeliveryOutcome = out.state === "queued" ? "queued"
      : out.state;
    made.push({ seq, reference: referenceOf(seq), kind: DIGEST_KIND,
      employeeId: id, to: first.to, state, reason: out.reason,
      language: first.language, paramKeys: Object.keys(params), params,
      day, at, holdUntil: null, test: false, channel: "email" });
    for (const e of mine) {
      done.set(e.seq, { state, reason: out.state === "delivered"
        ? "in-digest" : out.reason });
    }
  }
  const log = s.log.map((e) => {
    const d = done.get(e.seq);
    return d === undefined ? e : { ...e, state: d.state, reason: d.reason,
      holdUntil: null };
  });
  return { ...s, nextSeq: n, log: [...made.reverse(), ...log] };
}

function settle(s: NotifyEmailState, now: string): LogEntry[] {
  return s.log.map((e) => {
    if (e.state !== "queued" || e.reason === "digest" ||
      e.holdUntil === null || e.holdUntil > now) {
      return e;
    }
    const r = channel.prepare({ kind: e.kind, to: e.to, params: e.params,
      language: e.language, seq: e.seq });
    if (!r.ok) return { ...e, state: "failed", reason: r.code,
      holdUntil: null };
    const st = channel.status(channel.send(r.prepared), r.prepared);
    return { ...e, state: st.state === "queued" ? "queued" : st.state,
      reason: st.reason, holdUntil: null };
  });
}

function sendAll(s: NotifyEmailState, items: SendItem[], test: boolean)
  : NotifyEmailState {
  let n = s.nextSeq;
  const added: LogEntry[] = [];
  for (const it of items) added.push(deliver(s, it, test, n++));
  return { ...s, nextSeq: n, log: [...added.reverse(), ...s.log] };
}

const note = (s: NotifyEmailState, by: Stamp, what: string)
  : NotifyEmailState => ({ ...s, changes: [{ who: by.who, role: by.role,
  on: by.on, what }, ...s.changes] });

/**
 * One preference change. Required notices ignore a switch-off for e-mail
 * and in-app, and nobody can unsubscribe from them; the same object comes
 * back when nothing changes.
 */
function applyPref(p: Pref, c: PrefChange): Pref {
  switch (c.t) {
    case "opt":
      return isEssential(c.kind) && !c.on ? p
        : { ...p, optIn: { ...p.optIn, [c.kind]: c.on } };
    case "unsubscribe":
      return isEssential(c.kind) ? p
        : { ...p, optIn: { ...p.optIn, [c.kind]: false } };
    case "inApp":
      return isEssential(c.kind) && !c.on ? p
        : { ...p, inApp: { ...p.inApp, [c.kind]: c.on } };
    case "digest": return { ...p, digest: c.digest };
    case "lang": return { ...p, language: c.lang };
    case "quiet": return { ...p, quiet: c.quiet };
    case "address": return { ...p, address: c.address };
  }
}

export function reduceNotifyEmail<S extends NotifyEmailSlice>(st: S,
  a: NotifyEmailAction): S {
  const s = st.notifyEmail;
  let next: NotifyEmailState;
  switch (a.type) {
    case "notify-email-setting":
      if (a.change.t === "kind" && isEssential(a.change.kind) &&
        !a.change.on) {
        next = s;
        break;
      }
      next = a.change.t === "enabled"
        ? note({ ...s, enabled: a.change.on }, a.by,
          `E-mail notifications ${a.change.on ? "on" : "off"}`)
        : note({ ...s, kinds: { ...s.kinds, [a.change.kind]:
          a.change.on } }, a.by,
        `${a.change.kind} ${a.change.on ? "on" : "off"}`);
      break;
    case "notify-email-pref": {
      const p = prefOf(s, a.employeeId);
      const np = applyPref(p, a.change);
      next = np === p ? s
        : { ...s, prefs: { ...s.prefs, [a.employeeId]: np } };
      break;
    }
    case "notify-email-test": next = sendAll(s, [a.item], true); break;
    case "notify-email-batch": next = sendAll(s, a.items, false); break;
    case "notify-email-settle": {
      const now = stamp(a.day, a.at);
      next = collect({ ...s, log: settle(s, now) }, now);
      break;
    }
  }
  return { ...st, notifyEmail: next };
}

/** Quiet hours must be two different times. */
export const quietOk = (q: Quiet): boolean =>
  HHMM.test(q.start) && HHMM.test(q.end) && q.start !== q.end;

/**
 * For other modules to call later (not wired anywhere yet): the action
 * that queues one notice for a person. Their own opt-ins, address and
 * quiet hours decide what happens when it runs.
 */
export function queueNotice(state: NotifyEmailSlice, kind: EmailKind,
  employeeId: string, params: Record<string, string>,
  opts: { address?: string; day?: string; at?: string; by?: Stamp } = {})
  : NotifyEmailAction {
  const by = opts.by ?? { who: "System", role: "", on: opts.day ?? "" };
  const pref = prefOf(state.notifyEmail, employeeId);
  return { type: "notify-email-batch", by, items: [{ kind, employeeId,
    to: pref.address ?? opts.address ?? "", params,
    day: opts.day ?? by.on, at: opts.at ?? "10:00" }] };
}
