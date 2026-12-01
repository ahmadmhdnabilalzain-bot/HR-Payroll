import type { Role } from "../demo/state";
import { deliver } from "./deliver";
import type {
  DeliveryEvent,
  Destination,
  FailAt,
  InboxNote,
} from "./model";
import { fileName } from "./naming";
import { validateDestination } from "./rules";
import { say, type WordKey } from "./words";

/**
 * Reports by SFTP in the demo: the destinations a company adds, the
 * schedule of each of the three fixed reports, and the log of what was
 * sent. Nothing leaves the demo: `deliver` only builds the log line.
 * Every change names who, their role and the demo's date. HR and the
 * General manager only; any other role's action is refused (the state
 * is returned unchanged, so no audit line is written).
 */

export const REPORTS = ["bank-pay", "leave-register", "pension"] as const;
export type ReportKind = (typeof REPORTS)[number];

export interface ReportSpec {
  title: WordKey;
  ext: string;
  /** The demo file's size, in whole bytes. */
  bytes: number;
}

export const REPORT: Record<ReportKind, ReportSpec> = {
  "bank-pay": { title: "report.bank-pay", ext: "txt", bytes: 2048 },
  "leave-register": { title: "report.leave-register", ext: "csv",
    bytes: 860 },
  pension: { title: "report.pension", ext: "csv", bytes: 1320 },
};

export type Cadence = "daily" | "monthly";

export interface Schedule {
  destinationId: string | null;
  cadence: Cadence;
  /** The day of the month for a monthly schedule (1 to 28). */
  day: number;
  on: boolean;
}

/** Every report is off, with no destination, until someone switches it on. */
export const DEFAULT_SCHEDULE: Schedule = { destinationId: null,
  cadence: "monthly", day: 1, on: false };

export const DEFAULT_PATTERN = "{report}-{date}-{seq}.{ext}";
const NAME_MAX = 60;

/** HR and the General manager only. */
export const MAY_EDIT = (r: Role): boolean => r === "hr" || r === "gm";

export interface FileLogEntry extends DeliveryEvent {
  id: number;
  report: ReportKind;
  /** The employee who made the send. */
  by: string;
}

export interface FileDropState {
  destinations: Destination[];
  schedules: Record<ReportKind, Schedule>;
  log: FileLogEntry[];
  inbox: InboxNote[];
  nextDestination: number;
  nextFile: number;
}

export interface FileDropSlice { filedrop: FileDropState }

export const FILEDROP_INITIAL: FileDropSlice = { filedrop: {
  destinations: [],
  schedules: { "bank-pay": DEFAULT_SCHEDULE,
    "leave-register": DEFAULT_SCHEDULE, pension: DEFAULT_SCHEDULE },
  log: [],
  inbox: [],
  nextDestination: 1,
  nextFile: 1,
} };

/**
 * The actions. A destination carries no key: the key is typed into a
 * password field and never leaves the form; the reducer keeps only the
 * reference label ("Demo key N") that it creates.
 */
export type FileDropOp =
  | { op: "destination"; name: string; host: string; path: string;
    by: string; role: Role; at: string }
  | { op: "schedule"; report: ReportKind; destinationId: string | null;
    cadence: Cadence; day: number; on: boolean; by: string; role: Role;
    at: string }
  | { op: "send"; report: ReportKind; failAt: FailAt; by: string;
    role: Role; at: string };

export type FileDropAction = { type: "filedrop" } & FileDropOp;

export function reduceFileDrop<S extends FileDropSlice>(s: S,
  a: FileDropAction): S {
  if (!MAY_EDIT(a.role)) return s;
  const f = s.filedrop;
  const next = (x: FileDropState): S => ({ ...s, filedrop: x });
  switch (a.op) {
    case "destination": {
      const n = f.nextDestination;
      const dest: Destination = { id: `fd-${n}`, name: a.name.trim(),
        host: a.host.trim(), path: a.path.trim(), keyRef: `Demo key ${n}`,
        encrypt: true, namePattern: DEFAULT_PATTERN };
      if (dest.name === "" || dest.name.length > NAME_MAX) return s;
      if (validateDestination(dest).length > 0) return s;
      return next({ ...f, destinations: [...f.destinations, dest],
        nextDestination: n + 1 });
    }
    case "schedule": {
      const known = a.destinationId === null ||
        f.destinations.some((d) => d.id === a.destinationId);
      if (!known || !Number.isInteger(a.day) || a.day < 1 || a.day > 28) {
        return s;
      }
      // A report cannot be on without a destination to send to.
      if (a.on && a.destinationId === null) return s;
      const sched: Schedule = { destinationId: a.destinationId,
        cadence: a.cadence, day: a.day, on: a.on };
      return next({ ...f, schedules: { ...f.schedules,
        [a.report]: sched } });
    }
    case "send": {
      const dest = f.destinations.find((d) =>
        d.id === f.schedules[a.report].destinationId);
      if (dest === undefined) return s;
      const spec = REPORT[a.report];
      const n = f.nextFile;
      const named = fileName(dest.namePattern, { report: say("en",
        spec.title), date: a.at.slice(0, 10), seq: n % 1000,
      ext: spec.ext });
      if (!named.ok) return s;
      const res = deliver(dest, { name: named.name, bytes: spec.bytes,
        at: a.at }, a.at, a.failAt);
      const entry: FileLogEntry = { ...res.log, id: n, report: a.report,
        by: a.by };
      const notes = res.inboxNote === undefined ? [] : [{
        ...res.inboxNote, id: `${res.inboxNote.id}-${n}`,
      }];
      return next({ ...f, log: [entry, ...f.log],
        inbox: [...notes, ...f.inbox], nextFile: n + 1 });
    }
  }
}
