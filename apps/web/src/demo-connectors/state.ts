import { oppPort, pipelineOf, withOppState } from "../kernel/opp-port";
import {
  nextTaskId,
  reduceTasks,
  type TasksSlice,
} from "../demo/tasks-state";
import type {
  Batch,
  Change,
  ConnStore,
  Connector,
  IssueRow,
  IssueStatus,
  OppRow,
  Plan,
  ProblemCode,
} from "./connector";
import { isoValid } from "./dates";
import { EMPTY_PLAN } from "./connector";
import { connectorOf } from "./registry";

/**
 * The slice of the demo store for the Demo connectors. It keeps only
 * what people and runs did: which external id is which record of ours
 * (the link that makes a run idempotent), what was written back to the
 * demo issue tracker, which mapping rows are switched off, and the run
 * log (only ever added to, oldest first here, shown newest first). The
 * records themselves are made through the CRM's and the task list's own
 * actions, and the reducers here call those reducers; nothing is sent
 * outside the app.
 */
export interface LoggedProblem {
  /** The external id of the row. */
  ext: string;
  code: ProblemCode;
}

export interface RunLog {
  seq: number;
  connector: string;
  /** The person's id. */
  by: string;
  /** The demo's day. */
  on: string;
  /** Rows in the batch: created + updated + skipped + failed. */
  rows: number;
  created: number;
  updated: number;
  skipped: number;
  /** Rows that could not be taken; each is also listed as a problem. */
  failed: number;
  /** Every problem, a record made with its stage left included. */
  problems: LoggedProblem[];
}

export interface DemoConnSlice {
  /** `connector|external id` to the id of our record. */
  demoConnLinks: Record<string, string>;
  /** `connector|external id` to the status written to the tracker. */
  demoConnRemote: Record<string, IssueStatus>;
  /** `connector|mapping row id` set while the row is switched off. */
  demoConnOff: Record<string, true>;
  /** Oldest first; nothing is ever removed or changed. */
  demoConnRuns: RunLog[];
  demoConnSeq: number;
}

export type DemoConnAction =
  | { type: "dcn-run"; connector: string; batch: Batch;
    owners: Record<string, string>; by: string; on: string }
  | { type: "dcn-map"; connector: string; row: string; enabled: boolean;
    by: string; on: string };

export const DEMO_CONN_TYPES = { "dcn-run": true, "dcn-map": true } as const;

export const DEMO_CONN_INITIAL: DemoConnSlice = { demoConnLinks: {},
  demoConnRemote: {}, demoConnOff: {}, demoConnRuns: [], demoConnSeq: 1 };

/** What the reducers here read and write: this module's slice, the tasks
 * and the seat. The pipeline is reached through its port, with this
 * state in scope (kernel/opp-port.ts). */
export type DcHost = DemoConnSlice & TasksSlice &
  { tasksDone: string[]; role: string; readOnly: boolean };

const MAX_PROBLEMS = 50;
const key = (c: string, id: string): string => `${c}|${id}`;

/** The entries of a record that belong to one connector. */
function mine<T>(r: Readonly<Record<string, T>>, c: string):
  Record<string, T> {
  const out: Record<string, T> = {};
  for (const [k, v] of Object.entries(r)) {
    if (k.startsWith(`${c}|`)) out[k.slice(c.length + 1)] = v;
  }
  return out;
}

/** The store as the plan reads it. */
export function storeOf(s: DcHost, c: Connector,
  owners: Readonly<Record<string, string>>, today: string): ConnStore {
  const pipe = pipelineOf(s);
  return {
    today,
    links: mine(s.demoConnLinks, c.id),
    opps: pipe.rows.map((o) => ({ id: o.id, name: o.name,
      value: o.amountFils, stage: o.stage, closeBy: o.closeBy })),
    tasks: s.tasksMade.map((t) => ({ id: t.id, title: t.title,
      done: t.status === "done" || s.tasksDone.includes(t.id) })),
    remote: mine(s.demoConnRemote, c.id),
    stages: pipe.stages.map((x) => x.id),
    off: Object.keys(mine(s.demoConnOff, c.id)),
    owners,
  };
}

/** Whether this seat may run a connector or change a mapping row. */
const mayAct = (s: Pick<DcHost, "role" | "readOnly">): boolean =>
  (s.role === "hr" || s.role === "gm") && !s.readOnly;

export interface RunOutcome<S> {
  state: S;
  log: Omit<RunLog, "seq">;
  plan: Plan;
}

const note = (ext: string, label: string): string =>
  `Kept in step by the ${label}. External reference ${ext}. ` +
  "Nothing was sent to any system.";

/**
 * One run, worked out from the store as it stands: plan, then apply each
 * change through the existing CRM and task-list reducers. A change the
 * target refuses is a problem in the log, never dropped. Pure.
 */
export function runOf<S extends DcHost>(s: S, a: Extract<DemoConnAction,
  { type: "dcn-run" }>): RunOutcome<S> | null {
  const c = connectorOf(a.connector);
  if (c === undefined || !mayAct(s) || a.by === "" || !isoValid(a.on) ||
    (a.batch.kind === "opps") !== (c.target === "pipe")) return null;
  if (c.target === "pipe" && oppPort() === null) return unavailable(s, c, a);
  // The pipeline's writes land in the scope; its slice is taken back here.
  const scoped = withOppState(s, () => applyRun(s, c, a));
  // The port says which part of the state it kept (the pipeline's own).
  const kept = oppPort()?.takeState(scoped.state) ?? {};
  return { ...scoped.value, state: { ...scoped.value.state, ...kept } };
}

/** A run the pipeline cannot take: every row is logged as a problem. */
function unavailable<S extends DcHost>(s: S, c: Connector,
  a: Extract<DemoConnAction, { type: "dcn-run" }>): RunOutcome<S> {
  const rows: readonly { readonly ext: string }[] = a.batch.rows;
  const code: ProblemCode = "pipeline-unavailable";
  const problems = rows.map((r) => ({ ext: r.ext, code }));
  return { state: s, plan: { ...EMPTY_PLAN, problems },
    log: { connector: c.id, by: a.by, on: a.on, rows: rows.length,
      created: 0, updated: 0, skipped: 0, failed: rows.length,
      problems: problems.slice(0, MAX_PROBLEMS) } };
}

/** The plan, its changes applied in order. Runs inside the scope. */
function applyRun<S extends DcHost>(s: S, c: Connector,
  a: Extract<DemoConnAction, { type: "dcn-run" }>): RunOutcome<S> {
  const plan = c.plan(a.batch, storeOf(s, c, a.owners, a.on));
  let cur: S = s;
  const links = { ...s.demoConnLinks };
  const remote = { ...s.demoConnRemote };
  const problems: LoggedProblem[] = plan.problems.map((p) => ({ ext: p.ext,
    code: p.code }));
  let created = 0;
  let updated = 0;
  const bad = (ext: string, code: ProblemCode): void => {
    problems.push({ ext, code });
  };
  const off = (id: string): boolean =>
    s.demoConnOff[key(c.id, id)] === true;
  for (const ch of [...plan.create, ...plan.update]) {
    const r = apply(cur, ch, a, c.label, off);
    cur = r.state;
    if (r.ok) {
      if (ch.kind === "opp-create" || ch.kind === "task-create") created++;
      else updated++;
    }
    if (r.link !== undefined) links[key(c.id, ch.ext)] = r.link;
    if (r.remote !== undefined) remote[key(c.id, ch.ext)] = r.remote;
    if (r.problem !== undefined) bad(ch.ext, r.problem);
    if (r.stage !== undefined) bad(ch.ext, r.stage);
  }
  const failed = problems.filter((p) => p.code !== "stage-refused").length;
  const log: Omit<RunLog, "seq"> = { connector: c.id, by: a.by, on: a.on,
    rows: a.batch.rows.length, created, updated,
    skipped: plan.skip.length, failed,
    problems: problems.slice(0, MAX_PROBLEMS) };
  return { state: { ...cur, demoConnLinks: links, demoConnRemote: remote },
    log, plan };
}

interface Applied<S> {
  state: S;
  ok: boolean;
  link?: string;
  remote?: IssueStatus;
  /** The change was refused. */
  problem?: ProblemCode;
  /** The record was made or saved but its stage move was refused. */
  stage?: ProblemCode;
}

const fail = <S>(state: S): Applied<S> => ({ state, ok: false,
  problem: "refused" });

function apply<S extends DcHost>(s: S, ch: Change,
  a: Extract<DemoConnAction, { type: "dcn-run" }>, label: string,
  off: (id: string) => boolean): Applied<S> {
  switch (ch.kind) {
    case "opp-create": return createOpp(s, ch.row, a, off);
    case "opp-update": return updateOpp(s, ch, a);
    case "task-create": return createTask(s, ch.row, ch.ext, a, label);
    case "task-done": return markDone(s, ch.taskId, a);
    case "issue-done":
      return { state: s, ok: true, remote: "done" };
  }
}

/** A new opportunity at the stage the row asks for, or the first open
 * stage when that stage is switched off. The pipeline reports the stage
 * it ended in; a stage it refused is a problem row, the record is kept. */
function createOpp<S extends DcHost>(s: S, row: OppRow,
  a: { by: string; on: string; owners: Record<string, string> },
  off: (id: string) => boolean): Applied<S> {
  const p = oppPort();
  const first = p?.stages().find((x) => x.kind === "open");
  if (p === null || first === undefined) return fail(s);
  const want = off("stage") ? first.id : row.stage;
  const made = p.addOpportunity({ externalId: row.ext,
    name: off("name") ? row.ext : row.name, stage: want,
    amountFils: off("value") ? 0 : row.value,
    closeBy: off("closeBy") ? a.on : row.closeBy,
    owner: off("owner") ? a.by : a.owners[row.owner] ?? a.by,
    by: a.by, on: a.on });
  if (made === null) return fail(s);
  return { state: s, ok: true, link: made.id,
    ...(made.stage === want ? {} : { stage: "stage-refused" as const }) };
}

function updateOpp<S extends DcHost>(s: S, ch: Extract<Change,
  { kind: "opp-update" }>, a: { by: string; on: string }): Applied<S> {
  const p = oppPort();
  const base = p?.opportunities().find((o) => o.id === ch.oppId);
  if (p === null || base === undefined) {
    return { state: s, ok: false, problem: "gone" };
  }
  const f = ch.fields;
  if (f.includes("name") || f.includes("value") || f.includes("closeBy")) {
    const saved = p.updateOpportunity(base.id, {
      name: f.includes("name") ? ch.row.name : base.name,
      amountFils: f.includes("value") ? ch.row.value : base.amountFils,
      closeBy: f.includes("closeBy") ? ch.row.closeBy : base.closeBy,
    }, a.by, a.on);
    if (!saved) return fail(s);
  }
  const out: Applied<S> = { state: s, ok: true };
  if (!f.includes("stage")) return out;
  return p.moveOpportunity(base.id, ch.row.stage, a.by, a.on) ? out
    : { ...out, stage: "stage-refused" as const };
}

function createTask<S extends DcHost>(s: S, row: IssueRow, ext: string,
  a: { by: string; on: string; owners: Record<string, string> },
  label: string): Applied<S> {
  const id = nextTaskId(s);
  let next = reduceTasks(s, { type: "task-assign", draft: {
    title: `${row.key} ${row.title}`,
    assigneeId: a.owners[row.assignee] ?? a.by, assignerId: a.by,
    dueDate: row.due, linkedTo: { type: "project", id: row.project },
    createdBy: a.by, createdOn: a.on, note: note(ext, label) } });
  if (!next.tasksMade.some((t) => t.id === id)) return fail(s);
  if (row.status === "done") {
    next = reduceTasks(next, { type: "task-mark-done", id, by: a.by,
      on: a.on });
  }
  return { state: next, ok: true, link: id };
}

function markDone<S extends DcHost>(s: S, id: string,
  a: { by: string; on: string }): Applied<S> {
  const next = reduceTasks(s, { type: "task-mark-done", id, by: a.by,
    on: a.on });
  return { state: next, ok: next.tasksDone.includes(id) };
}

export function reduceDemoConn<S extends DcHost>(s: S,
  a: DemoConnAction): S {
  switch (a.type) {
    case "dcn-run": {
      const r = runOf(s, a);
      if (r === null) return s;
      return { ...r.state, demoConnSeq: s.demoConnSeq + 1,
        demoConnRuns: [...s.demoConnRuns,
          { ...r.log, seq: s.demoConnSeq }] };
    }
    case "dcn-map": {
      const c = connectorOf(a.connector);
      if (c === undefined || !mayAct(s) || a.by === "" ||
        !isoValid(a.on) || !c.mapping.some((m) => m.id === a.row)) return s;
      const k = key(c.id, a.row);
      if ((s.demoConnOff[k] !== true) === a.enabled) return s;
      const { [k]: _gone, ...rest } = s.demoConnOff;
      return { ...s, demoConnOff: a.enabled ? rest
        : { ...s.demoConnOff, [k]: true } };
    }
  }
}

/** The runs of one connector, newest first. */
export const runsOf = (s: Pick<DemoConnSlice, "demoConnRuns">, c: string):
  RunLog[] => s.demoConnRuns.filter((r) => r.connector === c).reverse();
