import { isoValid } from "@payroll/engine/crm";
import {
  rowOn,
  type Batch,
  type Change,
  type ConnStore,
  type Connector,
  type IssueRow,
  type IssueStatus,
  type MapRow,
  type Plan,
  type Problem,
  type Skip,
} from "./connector";

/** "Issue tracker (Demo connector)": the label is part of the contract. */
export const TRACKER_LABEL = "Issue tracker (Demo connector)";

export const TRACKER_MAPPING: readonly MapRow[] = [
  { id: "title", from: "Issue title", to: "Task title", on: true },
  { id: "status", from: "Issue status", to: "Task done", on: true },
  { id: "project", from: "Project", to: "Linked project", on: true },
  { id: "assignee", from: "Assignee", to: "Task assignee", on: true },
  { id: "due", from: "Due date", to: "Task due date", on: true },
];

interface Step { readonly from: string; readonly status: IssueStatus }

interface Issue extends Omit<IssueRow, "status"> {
  readonly status: IssueStatus;
  readonly steps?: readonly Step[];
}

/**
 * Fictional issues of a fictional tracker. Some move on a date, so a
 * later run has something to bring across. The last one has no title: a
 * problem row for the log.
 */
const ISSUES: readonly Issue[] = [
  { ext: "I-101", key: "DEMO-101", title: "Reword the welcome checklist",
    status: "done", project: "prj-credit-review", assignee: "hr",
    due: "2026-11-06" },
  { ext: "I-102", key: "DEMO-102", title: "Check the rota export layout",
    status: "in-progress", project: "prj-treasury-map", assignee: "manager",
    due: "2026-11-13",
    steps: [{ from: "2026-11-05", status: "done" }] },
  { ext: "I-103", key: "DEMO-103", title: "Tidy the leave balance note",
    status: "open", project: "prj-payments-recon", assignee: "gm",
    due: "2026-11-20",
    steps: [{ from: "2026-11-02", status: "in-progress" }] },
  { ext: "I-104", key: "DEMO-104", title: "Write the month-end handover",
    status: "open", project: "prj-credit-review", assignee: "hr",
    due: "2026-11-24" },
  { ext: "I-105", key: "DEMO-105", title: "",
    status: "open", project: "prj-treasury-map", assignee: "gm",
    due: "2026-11-30" },
];

/** The issue as the tracker holds it on a day. */
function asOn(i: Issue, now: string): IssueRow {
  const hit = [...(i.steps ?? [])].filter((x) => x.from <= now)
    .sort((a, b) => a.from < b.from ? 1 : -1)[0];
  return { ext: i.ext, key: i.key, title: i.title,
    status: hit?.status ?? i.status, project: i.project,
    assignee: i.assignee, due: i.due };
}

const STATUSES: readonly string[] = ["open", "in-progress", "done"];

function check(row: IssueRow, s: ConnStore): Problem["code"] | null {
  if (row.ext.trim() === "") return "id-missing";
  if (rowOn(s, "title") && row.title.trim() === "") return "title-missing";
  if (!STATUSES.includes(row.status)) return "status-unknown";
  if (rowOn(s, "project") && row.project.trim() === "") {
    return "project-missing";
  }
  if (rowOn(s, "due") && !isoValid(row.due)) return "date-bad";
  if (rowOn(s, "assignee") && s.owners[row.assignee] === undefined) {
    return "owner-unknown";
  }
  return null;
}

/**
 * What the batch would do to the task list, in both directions: an
 * issue that is done marks its task done; a task that is done sends its
 * issue to done on this run. Pure, and the same twice.
 */
function plan(batch: Batch, s: ConnStore): Plan {
  const create: Change[] = [];
  const update: Change[] = [];
  const skip: Skip[] = [];
  const problems: Problem[] = [];
  if (batch.kind !== "issues") return { create, update, skip, problems };
  const seen = new Set<string>();
  for (const row of batch.rows) {
    if (seen.has(row.ext)) {
      problems.push({ ext: row.ext, code: "duplicate" });
      continue;
    }
    seen.add(row.ext);
    const bad = check(row, s);
    if (bad !== null) {
      problems.push({ ext: row.ext, code: bad });
      continue;
    }
    const id = s.links[row.ext];
    if (id === undefined) {
      create.push({ kind: "task-create", ext: row.ext, row });
      continue;
    }
    const task = s.tasks.find((t) => t.id === id);
    if (task === undefined) {
      problems.push({ ext: row.ext, code: "gone" });
      continue;
    }
    if (!rowOn(s, "status")) {
      skip.push({ ext: row.ext, why: "status-off" });
      continue;
    }
    const issue: IssueStatus = s.remote[row.ext] ?? row.status;
    if (issue === "done" && !task.done) {
      update.push({ kind: "task-done", ext: row.ext, taskId: id });
    } else if (task.done && issue !== "done") {
      update.push({ kind: "issue-done", ext: row.ext, taskId: id });
    } else skip.push({ ext: row.ext, why: "unchanged" });
  }
  return { create, update, skip, problems };
}

export const TRACKER: Connector = {
  id: "tracker",
  label: TRACKER_LABEL,
  target: "tasks",
  mapping: TRACKER_MAPPING,
  fetch: (now) => ({ kind: "issues", rows: ISSUES.map((i) =>
    asOn(i, now)) }),
  plan,
};
