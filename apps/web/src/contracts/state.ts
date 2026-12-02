import type { GrantId } from "../nav/seats";
import { mayWork, seatOfState, type Seat } from "./access";
import { addDays, endOfTerm, isIso } from "./dates";
import type { Contract, ContractFields, ContractsSlice, ContractsState,
  Fils, Hist, HistKind, LinkKind, Settings, Step } from "./model";
import { isFils, LINK_KINDS } from "./model";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import { fieldsOk, reasonOk, settingsOk } from "./plan";
import { CONTRACTS_INITIAL } from "./seed";
import { contractOf, nextStep, senderOf } from "./world";

export type ContractsAction =
  | { type: "con-save"; id: string; fields: ContractFields; by: string;
    on: string }
  | { type: "con-send"; id: string; reviewers: string[];
    signatory: string; by: string; on: string }
  | { type: "con-signoff"; id: string; note: string; by: string;
    on: string }
  | { type: "con-decline"; id: string; reason: string; by: string;
    on: string }
  | { type: "con-reopen"; id: string; by: string; on: string }
  | { type: "con-renew"; id: string; startOn: string; months: number;
    value: Fils | null; by: string; on: string }
  | { type: "con-end"; id: string; reason: string; by: string; on: string }
  | { type: "con-ob-add"; contractId: string; title: string;
    ownerId: string; dueOn: string; by: string; on: string }
  | { type: "con-ob-done"; id: string; by: string; on: string }
  | { type: "con-ob-reopen"; id: string; by: string; on: string }
  | { type: "con-doc-add"; contractId: string; docId: string;
    name: string; by: string; on: string }
  | { type: "con-doc-remove"; id: string; by: string; on: string }
  | { type: "con-link-add"; contractId: string; kind: LinkKind;
    refId: string; text: string; by: string; on: string }
  | { type: "con-link-remove"; id: string; by: string; on: string }
  | { type: "con-setting"; settings: Settings; by: string; on: string };

export const CONTRACTS_TYPES = ["con-save", "con-send", "con-signoff",
  "con-decline", "con-reopen", "con-renew", "con-end", "con-ob-add",
  "con-ob-done", "con-ob-reopen", "con-doc-add", "con-doc-remove",
  "con-link-add", "con-link-remove", "con-setting"] as const;

type Host = ContractsSlice & { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean };

const pad = (n: number): string => String(n).padStart(4, "0");
const LIVE_EDIT = ["draft", "declined"] as const;
/** Contracts that may still gain obligations, documents and links. */
const openRec = (c: Contract): boolean => c.stored !== "ended" &&
  c.stored !== "declined" && c.stored !== "renewed";

/** Add a history line (the id is made here, from the counter). */
function note(p: ContractsState, contractId: string, kind: HistKind,
  by: string, on: string, text = ""): ContractsState {
  const h: Hist = { id: `hist-${p.next.hist}`, contractId, kind, by, on,
    note: text };
  return { ...p, history: [...p.history, h],
    next: { ...p.next, hist: p.next.hist + 1 } };
}

const put = (p: ContractsState, c: Contract): ContractsState =>
  ({ ...p, contracts: p.contracts.map((x) => x.id === c.id ? c : x) });

/**
 * The Contracts reducer. Every step is checked here and a step that
 * fails returns the state untouched (so it writes no audit line). A
 * history line is never deleted. Sign-off is an internal record kept in
 * order, by the named person; it is not an electronic signature.
 */
export function reduceContracts<S extends Host>(s: S, a: ContractsAction):
  S {
  const p = s.contracts;
  const set = (n: ContractsState | null): S => n === null ? s
    : { ...s, contracts: n };
  if (!mayWork(seatOfState(s))) return s;
  const c = "id" in a ? contractOf(p, a.id) : "contractId" in a
    ? contractOf(p, a.contractId) : undefined;
  switch (a.type) {
    case "con-save": return set(save(p, a, c));
    case "con-send": return set(c === undefined ? null : send(p, a, c));
    case "con-signoff": return set(c === undefined ? null
      : signoff(p, a, c));
    case "con-decline": return set(c === undefined ? null
      : decline(p, a, c));
    case "con-reopen": {
      if (c === undefined || c.stored !== "declined") return s;
      return set(note(put(p, { ...c, stored: "draft", steps: [],
        reason: "" }), c.id, "reopened", a.by, a.on));
    }
    case "con-renew": return set(c === undefined ? null
      : renew(p, a, c));
    case "con-end": {
      if (c === undefined || c.stored !== "signed-off" ||
        !reasonOk(a.reason)) return s;
      return set(note(put(p, { ...c, stored: "ended",
        reason: a.reason.trim() }), c.id, "ended", a.by, a.on,
      a.reason.trim()));
    }
    case "con-setting": return settingsOk(a.settings)
      ? set({ ...p, settings: { ...a.settings } }) : s;
    default:
  }
  return set(rest(p, a, c));
}

function save(p: ContractsState, a: Extract<ContractsAction,
  { type: "con-save" }>, c: Contract | undefined): ContractsState | null {
  const r = fieldsOk(a.fields);
  if (!r.ok) return null;
  if (a.id === "") {
    const n = p.next.contract;
    const made: Contract = { id: `con-${n}`, ref: `CON-${pad(n)}`,
      version: 1, previousId: null, ...r.fields, months: r.months,
      stored: "draft", steps: [], reason: "", by: a.by, on: a.on };
    return note({ ...p, contracts: [...p.contracts, made],
      next: { ...p.next, contract: n + 1 } }, made.id, "created", a.by,
    a.on);
  }
  if (c === undefined || !(LIVE_EDIT as readonly string[])
    .includes(c.stored)) return null;
  return note(put(p, { ...c, ...r.fields, months: r.months }), c.id,
    "edited", a.by, a.on);
}

function send(p: ContractsState, a: Extract<ContractsAction,
  { type: "con-send" }>, c: Contract): ContractsState | null {
  if (c.stored !== "draft" || a.signatory.trim() === "") return null;
  const people = [...a.reviewers, a.signatory];
  if (a.reviewers.length > 4 || people.some((x) => x.trim() === "") ||
    new Set(a.reviewers).size !== a.reviewers.length) return null;
  // With separate signers on, the sender could never sign off a step of
  // their own: refuse the send rather than leave it stuck in review.
  if (p.settings.separateSigner && people.includes(a.by)) return null;
  const steps: Step[] = [...a.reviewers.map((id): Step => ({
    role: "reviewer", personId: id, state: "waiting", on: "", note: "" })),
  { role: "signatory", personId: a.signatory, state: "waiting", on: "",
    note: "" }];
  return note(put(p, { ...c, stored: "in-review", steps, reason: "" }),
    c.id, "sent", a.by, a.on);
}

function signoff(p: ContractsState, a: Extract<ContractsAction,
  { type: "con-signoff" }>, c: Contract): ContractsState | null {
  const i = nextStep(c);
  if (i < 0 || c.steps[i]!.personId !== a.by) return null;
  if (p.settings.separateSigner && senderOf(p, c.id) === a.by) return null;
  const steps = c.steps.map((x, k): Step => k === i ? { ...x,
    state: "signed-off", on: a.on, note: a.note.trim() } : x);
  const done = steps.every((x) => x.state === "signed-off");
  return note(put(p, { ...c, steps,
    stored: done ? "signed-off" : "in-review" }), c.id, "signed-off", a.by,
  a.on, a.note.trim());
}

function decline(p: ContractsState, a: Extract<ContractsAction,
  { type: "con-decline" }>, c: Contract): ContractsState | null {
  const i = nextStep(c);
  if (i < 0 || c.steps[i]!.personId !== a.by ||
    !isDeclineReason(a.reason)) {
    return null;
  }
  const why = cleanReason(a.reason);
  const steps = c.steps.map((x, k): Step => k === i ? { ...x,
    state: "declined", on: a.on, note: why } : x);
  return note(put(p, { ...c, steps, stored: "declined", reason: why }),
    c.id, "declined", a.by, a.on, why);
}

function renew(p: ContractsState, a: Extract<ContractsAction,
  { type: "con-renew" }>, c: Contract): ContractsState | null {
  if (c.stored !== "signed-off" || !isIso(a.startOn) ||
    a.startOn <= c.startOn || !Number.isInteger(a.months) ||
    a.months < 1 || a.months > 600) return null;
  if (a.value !== null && (!isFils(a.value) || c.kind === "employee")) {
    return null;
  }
  const n = p.next.contract;
  const endOn = endOfTerm(a.startOn, a.months);
  const made: Contract = { ...c, id: `con-${n}`, ref: `CON-${pad(n)}`,
    version: c.version + 1, previousId: c.id, startOn: a.startOn, endOn,
    months: a.months, value: a.value, renewalOn: c.autoRenew
      ? addDays(endOn, 1) : "", stored: "signed-off", steps: [],
    reason: "", by: a.by, on: a.on };
  const old: Contract = { ...c, stored: "renewed" };
  const q = { ...put(p, old), contracts: [...put(p, old).contracts, made],
    next: { ...p.next, contract: n + 1 } };
  return note(note(q, c.id, "renewed", a.by, a.on, made.ref), made.id,
    "renewed-from", a.by, a.on, c.ref);
}

function rest(p: ContractsState, a: ContractsAction,
  c: Contract | undefined): ContractsState | null {
  switch (a.type) {
    case "con-ob-add": {
      if (c === undefined || !openRec(c) || a.title.trim() === "" ||
        a.title.length > 120 || a.ownerId.trim() === "" ||
        !isIso(a.dueOn)) return null;
      const q = { ...p, obligations: [...p.obligations, {
        id: `ob-${p.next.obligation}`, contractId: c.id,
        title: a.title.trim(), ownerId: a.ownerId, dueOn: a.dueOn,
        done: false, doneOn: "", by: a.by, on: a.on }],
      next: { ...p.next, obligation: p.next.obligation + 1 } };
      return note(q, c.id, "ob-added", a.by, a.on, a.title.trim());
    }
    case "con-ob-done": case "con-ob-reopen": {
      const o = p.obligations.find((x) => x.id === a.id);
      const k = o === undefined ? undefined : contractOf(p, o.contractId);
      const done = a.type === "con-ob-done";
      if (o === undefined || k === undefined || o.done === done) {
        return null;
      }
      const q = { ...p, obligations: p.obligations.map((x) => x.id === o.id
        ? { ...x, done, doneOn: done ? a.on : "" } : x) };
      return note(q, k.id, done ? "ob-done" : "ob-reopened", a.by, a.on,
        o.title);
    }
    case "con-doc-add": {
      if (c === undefined || !openRec(c) || a.name.trim() === "" ||
        a.name.length > 120 || p.attachments.some((x) =>
        x.contractId === c.id && (a.docId !== "" ? x.docId === a.docId
          : x.name === a.name.trim()))) return null;
      const q = { ...p, attachments: [...p.attachments, {
        id: `att-${p.next.attachment}`, contractId: c.id, docId: a.docId,
        name: a.name.trim(), by: a.by, on: a.on }],
      next: { ...p.next, attachment: p.next.attachment + 1 } };
      return note(q, c.id, "doc-added", a.by, a.on, a.name.trim());
    }
    case "con-doc-remove": {
      const x = p.attachments.find((y) => y.id === a.id);
      if (x === undefined) return null;
      return note({ ...p, attachments: p.attachments.filter((y) =>
        y.id !== a.id) }, x.contractId, "doc-removed", a.by, a.on, x.name);
    }
    case "con-link-add": {
      if (c === undefined || !openRec(c) || a.text.trim() === "" ||
        a.text.length > 120 || !LINK_KINDS.includes(a.kind) ||
        p.links.some((x) => x.contractId === c.id && x.kind === a.kind &&
          (a.refId !== "" ? x.refId === a.refId
            : x.text === a.text.trim()))) return null;
      const q = { ...p, links: [...p.links, { id: `lnk-${p.next.link}`,
        contractId: c.id, kind: a.kind, refId: a.refId,
        text: a.text.trim(), by: a.by, on: a.on }],
      next: { ...p.next, link: p.next.link + 1 } };
      return note(q, c.id, "link-added", a.by, a.on, a.text.trim());
    }
    case "con-link-remove": {
      const x = p.links.find((y) => y.id === a.id);
      if (x === undefined) return null;
      return note({ ...p, links: p.links.filter((y) => y.id !== a.id) },
        x.contractId, "link-removed", a.by, a.on, x.text);
    }
    default: return null;
  }
}

export { CONTRACTS_INITIAL };
export type { ContractsSlice, ContractsState };
