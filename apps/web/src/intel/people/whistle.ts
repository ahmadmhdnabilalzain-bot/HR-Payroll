import { createStore } from "./store";

/**
 * The concerns channel as its OWN service (LEDGER 24k, spec idea 4).
 * It has its own store, separate from the HR slice, and it is reached
 * only through the port below. Rules this file keeps:
 *  - a case holds a category, days, a thread and the HASH of the
 *    reporter's key; never a person, an address, a session, a device or
 *    a user agent;
 *  - the reporter authenticates with the key alone;
 *  - responders are recorded as a role and a day, never beside the
 *    reporter;
 *  - nothing here calls the demo's audit trail (it stamps who acted).
 *
 * DEMO ONLY: the store lives in this browser tab and the hash is a
 * small non-secret function. The demo screens say "Demo: anonymity is not
 * implemented in this build". A real service needs its own backend,
 * database and credentials, a slow salted hash, no access logs with
 * addresses, no browser storage and no analytics, and a security review.
 */

export type Speaker = "reporter" | "hr" | "reviewer" | "gm" | "chair";
export type Level = "reviewer" | "gm" | "chair";
export type CaseStatus = "new" | "open" | "closed";

export interface Msg { from: Speaker; text: string; on: string }

export interface Case {
  id: string;
  category: string;
  createdOn: string;
  keyHash: string;
  status: CaseStatus;
  /** Who must act next on the escalation path. */
  level: Level;
  /** The report names someone on the response path. */
  conflict: boolean;
  thread: Msg[];
}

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
  list(): Promise<Case[]>;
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

/** A small non-secret hash for the demo (not for real use). */
export function demoHash(text: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < text.length; i += 1) {
    a = Math.imul(a ^ text.charCodeAt(i), 16777619) >>> 0;
    b = Math.imul(b + a + i, 2246822519) >>> 0;
  }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0");
}

const ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789";

/** A random key shown once: WB- and six groups of four (120 bits). */
export function newKey(random: (n: number) => Uint8Array = bytes): string {
  const raw = random(24);
  const chars = Array.from(raw, (b) => ALPHABET[b % ALPHABET.length]);
  const groups = Array.from({ length: 6 }, (_, i) =>
    chars.slice(i * 4, i * 4 + 4).join(""));
  return `WB-${groups.join("-")}`;
}

function bytes(n: number): Uint8Array {
  const out = new Uint8Array(n);
  globalThis.crypto.getRandomValues(out);
  return out;
}

export const initialWhistle = (): WhistleState => ({
  seq: 3, log: [],
  cases: [
    { id: "CS-0001", category: "harassment", createdOn: "2026-10-20",
      keyHash: demoHash(DEMO_KEYS[0]), status: "open", level: "reviewer",
      conflict: false, thread: [
        { from: "reporter", on: "2026-10-20", text: "A colleague keeps " +
          "making remarks about my age in team meetings. Others have " +
          "noticed." },
        { from: "reviewer", on: "2026-10-22", text: "Thank you for raising " +
          "this. Can you say roughly when it started, and whether anyone " +
          "else would be willing to speak to us? You do not need to " +
          "tell us who you are." }] },
    { id: "CS-0002", category: "fraud", createdOn: "2026-10-25",
      keyHash: demoHash(DEMO_KEYS[1]), status: "new", level: "reviewer",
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

const byKey = (key: string): Case | undefined => {
  const h = demoHash(key.trim());
  return whistleStore.get().cases.find((c) => c.keyHash === h);
};

const view = (c: Case): CaseView => ({ id: c.id, category: c.category,
  status: c.status, thread: c.thread });

const note = (role: Speaker, day: string, action: string, caseId: string):
  void => put((s) => ({ ...s, log: [...s.log, { role, day, action,
  caseId }] }));

/** The in-browser port (demo). The real one is an HTTP service. */
export class DemoWhistlePort implements WhistlePort {
  open(category: string, text: string, day: string) {
    const key = newKey();
    const id = `CS-${String(whistleStore.get().seq).padStart(4, "0")}`;
    put((s) => ({ ...s, seq: s.seq + 1, cases: [...s.cases, { id,
      category, createdOn: day, keyHash: demoHash(key), status: "new",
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

  list() { return Promise.resolve(whistleStore.get().cases); }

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
