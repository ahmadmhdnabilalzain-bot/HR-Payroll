import {
  DIR_DEFAULT_ATTRS,
  DIR_DEFAULT_GROUP_SEATS,
  DIR_DEFAULT_WINNERS,
  connectorOf,
  planSync,
  replayWrites,
  type DirAttrMap,
  type DirConnectorId,
  type DirDraft,
  type DirEvent,
  type DirRunStatus,
  type DirWrite,
  type GroupSeatMap,
  type HrRecord,
  type DirRecord,
  type SyncPlan,
  type WinnerMap,
} from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import { seatIdsOf } from "../demo/data/adapter";
import { demoCompany } from "../tenant/company";

/**
 * Directory sync (P1): the one place the run log is read. The log is
 * only ever added to. Every view here (the switch, the mapping, each
 * run and where it stands, what is applied) is worked out from the
 * lines, so nothing is kept beside them.
 */
export interface DirSlice {
  dirLog: DirEvent[];
  /** The seq the next line takes. */
  nextDir: number;
}

export const DIR_INITIAL: DirSlice = { dirLog: [], nextDir: 1 };

/** A step as a screen makes it: who and when are filled in later. */
export type DistOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K> : never;
export type DirStep = DistOmit<DirDraft, "by" | "role" | "at">;

type Ev<K extends DirEvent["kind"]> = Extract<DirEvent, { kind: K }>;

export interface DirSetting {
  /** The Setup switch: the feature switch's state, never a log line. */
  on: boolean;
  connector: DirConnectorId;
}

/** The connector HR chose last, from the log. The default until then. */
export function chosenConnectorOf(log: readonly DirEvent[])
  : DirConnectorId {
  let out: DirConnectorId = "directory-a";
  for (const e of log) {
    if (e.kind === "setting") out = e.connector;
  }
  return out;
}

/** The switch (`on`, read from the feature switch by the caller) and the
 * connector. Pure: nothing about `on` is read from the log. */
export function settingOf(log: readonly DirEvent[], on: boolean)
  : DirSetting {
  return { on, connector: chosenConnectorOf(log) };
}

export interface DirMapping {
  attrs: DirAttrMap;
  groupSeats: GroupSeatMap;
  winners: WinnerMap;
}

/** The defaults until HR saves a mapping. */
export function mappingOf(log: readonly DirEvent[]): DirMapping {
  let out: DirMapping = { attrs: DIR_DEFAULT_ATTRS,
    groupSeats: DIR_DEFAULT_GROUP_SEATS, winners: DIR_DEFAULT_WINNERS };
  for (const e of log) {
    if (e.kind === "mapping") {
      out = { attrs: e.attrs, groupSeats: e.groupSeats,
        winners: e.winners };
    }
  }
  return out;
}

/** A run and where it stands, worked out from its lines. */
export interface RunView {
  /** The seq of its prepare line: the run's number. */
  seq: number;
  status: DirRunStatus;
  prepare: Ev<"prepare">;
  signoff: Ev<"signoff"> | null;
  decline: Ev<"decline"> | null;
  apply: Ev<"apply"> | null;
}

export function runsOf(log: readonly DirEvent[]): RunView[] {
  const runs = new Map<number, RunView>();
  for (const e of log) {
    if (e.kind === "prepare") {
      runs.set(e.seq, { seq: e.seq, status: e.dryRun ? "dry-run"
        : "prepared", prepare: e, signoff: null, decline: null,
      apply: null });
      continue;
    }
    if (e.kind === "signoff" || e.kind === "decline" ||
      e.kind === "apply") {
      const r = runs.get(e.run);
      if (r === undefined) continue;
      if (e.kind === "signoff") runs.set(e.run, { ...r,
        status: "signed-off", signoff: e });
      else if (e.kind === "decline") runs.set(e.run, { ...r,
        status: "declined", decline: e });
      else runs.set(e.run, { ...r, status: "applied", apply: e });
    }
  }
  return [...runs.values()];
}

export const runOf = (log: readonly DirEvent[], seq: number)
  : RunView | null => runsOf(log).find((r) => r.seq === seq) ?? null;

/** The one run still waiting (prepared or signed off), or null. */
export const openRunOf = (log: readonly DirEvent[]): RunView | null =>
  runsOf(log).find((r) => r.status === "prepared" ||
    r.status === "signed-off") ?? null;

/** Every write any applied run made, in log order. */
export const writesOf = (log: readonly DirEvent[]): DirWrite[] =>
  log.flatMap((e) => e.kind === "apply" ? e.writes : []);

export const runRef = (seq: number): string =>
  `DIR-${String(seq).padStart(4, "0")}`;

// ---- the HR snapshot and the current state --------------------------

/** HR's people as the planner reads them (identity and job only). */
export function hrBase(d: DemoData): HrRecord[] {
  const c = demoCompany();
  const seats = seatIdsOf(c);
  return d.people.people().map((p) => {
    const boss = p.approverId === p.id ? null
      : d.people.person(p.approverId);
    return { employeeNumber: p.number, name: p.name.en, email: p.email,
      department: p.department.en, jobTitle: p.role.en,
      managerNumber: boss?.number ?? "",
      seat: seats.get(p.id) ?? "employee",
      status: p.status === "left" ? "leaver" : "active" };
  });
}

export interface DirNow {
  setting: DirSetting;
  mapping: DirMapping;
  hr: HrRecord[];
  directory: DirRecord[];
  /** The preview as it stands now, after every applied line. */
  plan: SyncPlan;
}

/** The directory and HR after every applied line, and the preview of
 * what is still left to do. Pure: the same log and switch give the same
 * answer. `on` is the feature switch (`featureOn["directory-sync"]`). */
export function dirNow(d: DemoData, log: readonly DirEvent[],
  on: boolean): DirNow {
  const setting = settingOf(log, on);
  const mapping = mappingOf(log);
  const base = hrBase(d);
  const dir = connectorOf(setting.connector).list(base);
  const rep = replayWrites(base, dir, writesOf(log), mapping.attrs,
    mapping.groupSeats);
  const plan = planSync({ hr: rep.hr, directory: rep.directory,
    attrs: mapping.attrs, groupSeats: mapping.groupSeats,
    winners: mapping.winners });
  return { setting, mapping, hr: rep.hr, directory: rep.directory, plan };
}
