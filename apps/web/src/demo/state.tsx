import { b6FromState, mirrorB6 } from "../b6/gate";
import { mirrorFeatures } from "../feature-switch/mirror";
import { mirrorTalent } from "../talentx/switch/mirror";
import { mirrorHireplus } from "../hireplus/mirror";
import { mirrorXtra } from "../engage/xtra/mirror";
import { mirrorPerf } from "../perf/switches/mirror";
import { mirrorFin } from "../finswitch/mirror";
import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import type { DemoData, DemoSource } from "./data/types";
import { seatHolders } from "./seats";
import {
  readSignedIn,
  signInStaff,
  supportNowMs,
  withMe,
} from "./sign-in";
import type { GrantId } from "../nav/seats";
import { auditFor } from "./audit-actions";
import { withSessionPeople } from "./people-overlay";
import { loadStory, usePersistStory } from "./persist";
import { lazyRecord } from "../kernel/lazy";
import { withHolds } from "../payfx/hold";
import { withSplits } from "../payfx/selpay";
import { registry } from "../kernel/registry";
import { seedHistory } from "./history-seed";
import { seedTime } from "./time-seed";
import { seedPro } from "./pro-seed";
import { seedUaePass } from "../shell/uaepass-state";
/** manager and employee: the team view and the self view; it: the IT
 * manager (access, connections, the audit chain; no company pay). */
export type Role = "hr" | "gm" | "manager" | "employee" | "it";
/**
 * A top-level route section (`#/people/...`). A module declares its
 * sections in its `module.ts` with `interface SectionMap { people: true }`
 * (module augmentation), so this file never lists them; the list at run
 * time is the registry's (kernel/registry.ts).
 */
export interface SectionMap {}
export type Section = keyof SectionMap;

export type Verdict = "approve" | "decline";

/** How a non-IBAN issue was settled; IBANs settle through the check. */
export type Resolution = "reviewed" | "renewal";

/**
 * The demo's state: the base fields here, and one slice per module that
 * adds some. A module's `module.ts` adds its slice with
 * `interface DemoState extends XSlice {}` (module augmentation), so this
 * file never lists the slices.
 */
export interface DemoState {
  role: Role;
  /** Someone picked a person on the sign-in screen (demo/sign-in.ts). */
  signedIn: boolean;
  /** One of the other staff, signed in as the employee; else null. */
  meId: string | null;
  /** Grants held on the seat (nav/seats.ts); none for the personas. */
  seatGrants: readonly GrantId[];
  /** The support seat signed in as (sign-in.ts "support:<id>"), else
   * null. The guard reads it with supportSeats and supportNow. */
  supportId: string | null;
  /** The demo clock (sign-in.ts supportNowMs), epoch ms, set with a
   * support sign-in; the guard judges the seat at this moment. */
  supportNow?: number;
  /** The chairman's read-only board (demo/sign-in.ts CHAIRMAN). */
  readOnly: boolean;
  hideAmounts: boolean;
  /** Employee id to the IBAN a person entered (re-checked live). */
  ibans: Record<string, string>;
  resolved: Record<string, Resolution>;
  /** Approval id to the decision recorded for it. */
  decided: Record<string, Verdict>;
  /** Issue id to open and focus (from the palette or primary action). */
  focusIssue: string | null;
  sourcesOpen: boolean;
  /** Home tasks marked done in the demo (task ids). */
  tasksDone: string[];
  /** Notifications marked read in the demo (notification ids). */
  notesRead: string[];
}

/** The actions the base state handles itself. */
export type BaseAction =
  | { type: "role"; role: Role }
  | { type: "sign-in"; role: Role; meId: string | null;
    readOnly?: boolean; grants?: readonly GrantId[];
    supportId?: string | null; supportNow?: number }
  | { type: "sign-out" }
  | { type: "toggle-amounts" }
  | { type: "iban"; employeeId: string; value: string }
  | { type: "unset-iban"; employeeId: string }
  | { type: "resolve"; id: string; how: Resolution }
  | { type: "reopen"; id: string }
  | { type: "decide"; id: string; verdict: Verdict }
  | { type: "undecide"; id: string }
  | { type: "focus-issue"; id: string | null }
  | { type: "sources"; open: boolean }
  | { type: "task-done"; id: string }
  | { type: "task-undone"; id: string }
  | { type: "notes-read"; ids: string[] }
  | { type: "notes-unread"; ids: string[] };

/**
 * The actions of the modules: each `module.ts` adds its own with
 * `interface ActionMap { okr: OkrAction }` (module augmentation), and
 * the reducer finds the slice by the action's type (kernel/registry.ts).
 */
export interface ActionMap {}
export type Action = BaseAction | ActionMap[keyof ActionMap];

const BASE_INITIAL = {
  role: "hr", signedIn: false, meId: null, seatGrants: [], readOnly: false,
  supportId: null,
  hideAmounts: false, ibans: {},
  resolved: {}, decided: {},
  focusIssue: null, sourcesOpen: false, tasksDone: [], notesRead: [],
};

/** The base state plus every module's slice (kernel/registry.ts). */
export const INITIAL: DemoState = lazyRecord(() => ({ ...BASE_INITIAL,
  ...registry().slices().initial }) as unknown as DemoState);

/** The state with its support sign-in set (or cleared, with no seat
 * and no clock): the seat id, and the demo clock the guard reads. */
function withSupport(s: DemoState, supportId: string | null,
  supportNow?: number): DemoState {
  const { supportNow: _old, ...rest } = s;
  return supportNow === undefined ? { ...rest, supportId }
    : { ...rest, supportId, supportNow };
}

function without<T>(r: Record<string, T>, key: string): Record<string, T> {
  const { [key]: _gone, ...rest } = r;
  return rest;
}

/**
 * Once the pay file is issued, an account number or a salary hold no
 * longer edits the run, the file total or the held figure: a change is
 * a rectification (an Other payment), never an edit of the issued run
 * (LEDGER 24az, 24ba). The screens say so in place of the control; this
 * keeps a stale Undo, the palette or a future screen from doing it.
 */
const EDITS_THE_RUN: ReadonlySet<string> = new Set(["iban", "unset-iban",
  "salary-hold", "salary-release"]);

/**
 * True when a decision may no longer change: it exists and the pay file
 * it led to has been issued (the books can mark a file paid only after).
 * The journals hang on the decision, so changing it would make them
 * vanish; after issue the way back is a rectification (LEDGER 24bq).
 */
export function decisionLocked(s: DemoState, id: string): boolean {
  if (s.decided[id] === undefined) return false;
  const file = s.runFlow.file;
  return file !== null && (file.run ?? id) === id;
}

export function reduce(s: DemoState, a: Action): DemoState {
  if (EDITS_THE_RUN.has(a.type) && s.runFlow.file !== null) return s;
  switch (a.type) {
    case "role":
      return { ...withSupport(s, null), role: a.role, meId: null,
        seatGrants: [], readOnly: false, eidShown: null };
    case "sign-in": return { ...withSupport(s, a.supportId ?? null,
      a.supportNow), role: a.role, meId: a.meId,
      seatGrants: a.grants ?? [], readOnly: a.readOnly === true,
      signedIn: true, eidShown: null };
    case "sign-out":
      return { ...withSupport(s, null), signedIn: false, readOnly: false,
        eidShown: null };
    case "toggle-amounts": return { ...s, hideAmounts: !s.hideAmounts };
    case "iban":
      return { ...s, ibans: { ...s.ibans, [a.employeeId]: a.value } };
    case "unset-iban": return { ...s, ibans: without(s.ibans, a.employeeId) };
    case "resolve":
      return { ...s, resolved: { ...s.resolved, [a.id]: a.how } };
    case "reopen": return { ...s, resolved: without(s.resolved, a.id) };
    case "decide":
      // The final sign-off waits for the Finance check (LEDGER 24bf),
      // from whichever screen it is sent.
      if (a.verdict === "approve" && s.runFlow.hold === a.id) return s;
      // A sign-off is not changed once the file exists (LEDGER 24bq).
      if (decisionLocked(s, a.id)) return s;
      return { ...s, decided: { ...s.decided, [a.id]: a.verdict } };
    // No recall once the pay file is issued (LEDGER 24bf, 24bq).
    case "undecide": return decisionLocked(s, a.id) ? s
      : { ...s, decided: without(s.decided, a.id) };
    case "focus-issue": return { ...s, focusIssue: a.id };
    case "sources": return { ...s, sourcesOpen: a.open };
    case "task-done": return s.tasksDone.includes(a.id) ? s
      : { ...s, tasksDone: [...s.tasksDone, a.id] };
    case "task-undone":
      return { ...s, tasksDone: s.tasksDone.filter((x) => x !== a.id) };
    case "notes-read":
      return { ...s, notesRead: [...new Set([...s.notesRead, ...a.ids])] };
    case "notes-unread": return { ...s,
      notesRead: s.notesRead.filter((x) => !a.ids.includes(x)) };
    default: {
      const reg = registry();
      const slice = reg.slices().reducers.get(a.type);
      if (slice === undefined) return s;
      // Cross-module steps (task 27): none unless a wiring module is in.
      return reg.effectsFor(a.type).reduce((n, e) => e.run(s, n, a),
        slice.reduce(s, a));
    }
  }
}

/**
 * The demo store. `data` is the company as the state makes it (IBANs
 * entered re-run the salary file check); `source` answers "would this
 * IBAN pass?"; `state` holds every choice made; `dispatch` changes it.
 */
export interface Demo {
  source: DemoSource;
  data: DemoData;
  state: DemoState;
  dispatch(a: Action): void;
}

/** A browser that signed in before starts signed in (sign-in.ts). */
function signedInAtLoad(s: DemoState, src: DemoSource): DemoState {
  const d = src.at({});
  const who = readSignedIn(signInStaff(d), seatHolders(d));
  if (who === null) return s;
  const support = who.supportId ?? null;
  return { ...withSupport(s, support, support === null ? undefined
    : supportNowMs(d)), role: who.role, meId: who.meId,
    seatGrants: who.grants ?? [], readOnly: who.readOnly === true,
    signedIn: true };
}

const DemoContext = createContext<Demo | null>(null);

/** Demo state lives in memory and, for the tab, in sessionStorage
 * (demo/persist.ts): a reload keeps the story; "Reset the demo story"
 * (the role menu) or `?reset=1` starts it again. */
export function DemoProvider(p: { source: DemoSource;
  children: ReactNode }) {
  const [state, rawDispatch] = useReducer(reduce, INITIAL,
    (s0) => {
      const d = p.source.at({});
      const seeded = seedUaePass(seedPro(seedTime(seedHistory({ ...s0 },
        d, reduce), d, reduce), d, reduce), d.people.personas().employeeId);
      return signedInAtLoad(loadStory(seeded), p.source);
    });
  usePersistStory(state);
  mirrorTalent(state.talentOn);
  mirrorHireplus(state.hireOn);
  mirrorB6(b6FromState(state));
  mirrorPerf(state.perfOn);
  mirrorFeatures(state.featureOn);
  mirrorXtra(state.xtraOn);
  mirrorFin(state.finOn);
  const { newHires, decided, reqSteps, reqMade, salaryHolds, selPay,
    resignations, resignMarks, resignChanges, newEndings } = state;
  const data = useMemo(() => withSplits(withHolds(withMe(
    withSessionPeople(p.source.at(state.ibans),
      { newHires, decided, reqSteps, reqMade, resignations, resignMarks,
        resignChanges, newEndings }),
    state.meId, state.role === "manager"), { salaryHolds }), { selPay }),
  [p.source, state.ibans, state.meId, state.role, newHires, decided,
    reqSteps, reqMade, salaryHolds, selPay, resignations, resignMarks,
    resignChanges, newEndings]);
  const latest = useRef({ state, data });
  latest.current = { state, data };
  /** Every action that matters also adds one entry to the audit trail
   * (audit-actions.ts), once it changed something. */
  const dispatch = useCallback((a: Action): void => {
    const { state: s, data: d } = latest.current;
    const next = reduce(s, a);
    rawDispatch(a);
    const entry = next === s ? null : auditFor(a, s, d);
    if (entry === null) return;
    const ap: Action = { type: "audit-append", entry };
    rawDispatch(ap);
    latest.current = { state: reduce(next, ap), data: d };
  }, []);
  const value = useMemo(() => ({ source: p.source, data, state,
    dispatch }), [p.source, data, state, dispatch]);
  return (
    <DemoContext.Provider value={value}>{p.children}</DemoContext.Provider>
  );
}

/** The store, or null outside the provider (shared templates). */
export function useOptionalDemo(): Demo | null {
  return useContext(DemoContext);
}

export function useDemo(): Demo {
  const v = useContext(DemoContext);
  if (v === null) throw new Error("useDemo outside DemoProvider");
  return v;
}
