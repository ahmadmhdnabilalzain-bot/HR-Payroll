import { digestOf, randomHex } from "../../lib/secrets";
import { createStore } from "./store";

/**
 * The concerns channel as its OWN service (LEDGER 24k, spec idea 4).
 * It has its own store, separate from the HR slice, and it is reached
 * only through the port below. Rules this file keeps:
 *  - a case holds a category, days, a thread and the SHA-256 DIGEST of
 *    the reporter's key, never the key; never a person, an address, a
 *    session, a device or a user agent;
 *  - the key is 128 random bits, shown once, and is never derived from
 *    the report's number, date or text;
 *  - the reporter authenticates with the key alone, matched on the full
 *    digest;
 *  - responders never read a digest (see publicCase);
 *  - responders are recorded as a role and a day, never beside the
 *    reporter;
 *  - nothing here calls the demo's audit trail (it stamps who acted).
 *
 * DEMO ONLY: the store lives in this browser tab. The demo screens say
 * "Demo: anonymity is not implemented in this build". A real service
 * needs its own backend, database and credentials, rate limits on key
 * guesses, no access logs with addresses, no browser storage and no
 * analytics, and a security review. The key is random, so a fast digest
 * is enough for it; the lookup rate limit is what matters.
 */

export type Speaker = "reporter" | "hr" | "reviewer" | "gm" | "chair";
export type Level = "reviewer" | "gm" | "chair";
export type CaseStatus = "new" | "open" | "closed";

export interface Msg { from: Speaker; text: string; on: string }

export interface Case {
  id: string;
  category: string;
  createdOn: string;
  /** SHA-256 of the reporter's key (64 hex digits). Never the key. */
  keyDigest: string;
  status: CaseStatus;
  /** Who must act next on the escalation path. */
  level: Level;
  /** The report names someone on the response path. */
  conflict: boolean;
  thread: Msg[];
}

/** A case as a responder reads it: the reporter's digest is left out. */
export type PublicCase = Omit<Case, "keyDigest">;

export interface CaseView {
  id: string;
  category: string;
  status: CaseStatus;
  thread: Msg[];
}

export interface Responder { role: Speaker; day: string }

/** The shape of the real service's boundary (key-only, no metadata). */
export interface WhistlePort {
  /** Reporter: opens a case, returns the key once. */
  open(category: string, text: string, day: string)
    : Promise<{ key: string; caseId: string }>;
  /** Reporter: reply on the thread by key. */
  reply(key: string, text: string, day: string): Promise<boolean>;
  /** Reporter: read the thread by key. */
  read(key: string): Promise<CaseView | null>;
  /** Responders only (the real service checks the role itself). */
  list(): Promise<PublicCase[]>;
  respond(caseId: string, text: string, as: Speaker, day: string)
    : Promise<boolean>;
  escalate(caseId: string, to: Level, day: string, by: Speaker)
    : Promise<boolean>;
  close(caseId: string, day: string, by: Speaker): Promise<boolean>;
}

export interface WhistleState {
  cases: Case[];
  seq: number;
  /** Responder actions only: a role and a day. */
  log: { role: Speaker; day: string; action: string; caseId: string }[];
}

/** Demo keys for the seeded cases, shown on the check page (demo). */
export const DEMO_KEYS = ["WB-DEMO-HARA-0001", "WB-DEMO-FRAU-0002"] as const;

/** The form a key is matched in: trimmed and in upper case. */
const normaliseKey = (key: string): string => key.trim().toUpperCase();

/** The digest a case keeps for its key: SHA-256, all 64 hex digits. */
const digestKey = (key: string): string => digestOf(normaliseKey(key));

/**
 * The case a key opens, or undefined. The key is digested and compared
 * on the full digest, never on a prefix or a shorter hash.
 */
export function caseForKey(cases: readonly Case[], key: string):
  Case | undefined {
  const d = digestKey(key);
  return cases.find((c) => c.keyDigest === d);
}

/**
 * A random key, shown once: "WB-" and eight groups of four hex digits.
 * The 32 digits come from the platform's CSPRNG (randomHex), which is
 * 128 random bits.
 */
export function newKey(): string {
  const hex = randomHex(16).toUpperCase();
  const groups = Array.from({ length: 8 }, (_, i) =>
    hex.slice(i * 4, i * 4 + 4));
  return `WB-${groups.join("-")}`;
}

export const initialWhistle = (): WhistleState => ({
  seq: 3, log: [],
  cases: [
    { id: "CS-0001", category: "harassment", createdOn: "2026-10-20",
      keyDigest: digestKey(DEMO_KEYS[0]), status: "open", level: "reviewer",
      conflict: false, thread: [
        { from: "reporter", on: "2026-10-20", text: "A colleague keeps " +
          "making remarks about my age in team meetings. Others have " +
          "noticed." },
        { from: "reviewer", on: "2026-10-22", text: "Thank you for raising " +
          "this. Can you say roughly when it started, and whether anyone " +
          "else would be willing to speak to us? You do not need to " +
          "tell us who you are." }] },
    { id: "CS-0002", category: "fraud", createdOn: "2026-10-25",
      keyDigest: digestKey(DEMO_KEYS[1]), status: "new", level: "reviewer",
      conflict: false, thread: [
        { from: "reporter", on: "2026-10-25", text: "Two supplier " +
          "invoices in the same month look duplicated. I think they were " +
          "signed off by the same person who raised them." }] }],
});

export const whistleStore = createStore<WhistleState>(initialWhistle);

const put = (f: (s: WhistleState) => WhistleState): void =>
  whistleStore.set(f(whistleStore.get()));

const patchCase = (id: string, f: (c: Case) => Case): boolean => {
  const s = whistleStore.get();
  if (!s.cases.some((c) => c.id === id)) return false;
  put((x) => ({ ...x, cases: x.cases.map((c) => c.id === id ? f(c) : c) }));
  return true;
};

const byKey = (key: string): Case | undefined =>
  caseForKey(whistleStore.get().cases, key);

const view = (c: Case): CaseView => ({ id: c.id, category: c.category,
  status: c.status, thread: c.thread });

/** The case without the reporter's digest: what responders may read. */
const publicCase = (c: Case): PublicCase => ({ id: c.id,
  category: c.category, createdOn: c.createdOn, status: c.status,
  level: c.level, conflict: c.conflict, thread: c.thread });

const note = (role: Speaker, day: string, action: string, caseId: string):
  void => put((s) => ({ ...s, log: [...s.log, { role, day, action,
  caseId }] }));

/** The in-browser port (demo). The real one is an HTTP service. */
export class DemoWhistlePort implements WhistlePort {
  open(category: string, text: string, day: string) {
    const key = newKey();
    const id = `CS-${String(whistleStore.get().seq).padStart(4, "0")}`;
    put((s) => ({ ...s, seq: s.seq + 1, cases: [...s.cases, { id,
      category, createdOn: day, keyDigest: digestKey(key), status: "new",
      level: "reviewer", conflict: false, thread: [{ from: "reporter",
        text, on: day }] }] }));
    return Promise.resolve({ key, caseId: id });
  }

  reply(key: string, text: string, day: string) {
    const c = byKey(key);
    if (c === undefined || c.status === "closed") {
      return Promise.resolve(false);
    }
    return Promise.resolve(patchCase(c.id, (x) => ({ ...x,
      thread: [...x.thread, { from: "reporter", text, on: day }] })));
  }

  read(key: string) {
    const c = byKey(key);
    return Promise.resolve(c === undefined ? null : view(c));
  }

  list() { return Promise.resolve(whistleStore.get().cases.map(publicCase)); }

  respond(caseId: string, text: string, as: Speaker, day: string) {
    const done = patchCase(caseId, (c) => ({ ...c, status: "open",
      thread: [...c.thread, { from: as, text, on: day }] }));
    if (done) note(as, day, "replied", caseId);
    return Promise.resolve(done);
  }

  escalate(caseId: string, to: Level, day: string, by: Speaker) {
    const done = patchCase(caseId, (c) => ({ ...c, level: to,
      thread: [...c.thread, { from: by, on: day, text: `Passed to the ` +
        `${to === "gm" ? "General manager" : to === "chair" ? "chairman"
          : "reviewer"}.` }] }));
    if (done) note(by, day, `escalated to ${to}`, caseId);
    return Promise.resolve(done);
  }

  close(caseId: string, day: string, by: Speaker) {
    const done = patchCase(caseId, (c) => ({ ...c, status: "closed" }));
    if (done) note(by, day, "closed", caseId);
    return Promise.resolve(done);
  }
}

export const whistlePort: WhistlePort = new DemoWhistlePort();
