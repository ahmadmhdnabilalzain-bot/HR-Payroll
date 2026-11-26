import {
  SUMMARY_NOTE,
  type ActionItem,
  type Evidence,
  type MeetingSummary,
  type SummaryPoint,
} from "@payroll/contract";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { meetingSealer, type MeetingSealer } from "./view";

export interface SummaryRow {
  id: string;
  company_id: string;
  meeting_id: string;
  transcript_id: string;
  status: MeetingSummary["status"];
  provider: string;
  model: string | null;
  points_enc: string | null;
  rejected_count: number;
  flags: string[] | string;
  attempts: number;
  lease_until: string | null;
  created_by: string;
  created_at: string;
  completed_at: string | null;
  erase_requested_at: string | null;
  purged_at: string | null;
}

export interface ItemRow {
  id: string;
  company_id: string;
  meeting_id: string;
  summary_id: string;
  status: ActionItem["status"];
  text_enc: string | null;
  quote_enc: string | null;
  segment_text_enc: string | null;
  segment_from: number;
  segment_to: number;
  start_ms: number;
  end_ms: number;
  speaker_labels: string[] | string;
  suggested_assignee_enc: string | null;
  suggested_due_enc: string | null;
  assignee_user_id: string | null;
  due_date: string | null;
  task_id: string | null;
  decided_by: string | null;
  decided_at: string | null;
  edited: boolean;
  created_at: string;
}

/** text[] comes back as an array (pg) or text (older drivers). */
export const list = (v: string[] | string | null): string[] =>
  Array.isArray(v) ? v : String(v ?? "").replace(/^\{|\}$/g, "")
    .split(",").filter(Boolean).map((x) => x.replace(/^"|"$/g, ""));

const T = "meeting_action_items";
const open = (s: MeetingSealer, id: string, col: string, v: string | null) =>
  v === null ? null : s.open(T, col, id, v);

export function itemView(s: MeetingSealer, r: ItemRow): ActionItem {
  const evidence: Evidence = { quote: open(s, r.id, "quote", r.quote_enc)
    ?? "", segmentFrom: r.segment_from, segmentTo: r.segment_to,
  startMs: r.start_ms, endMs: r.end_ms,
  segmentText: open(s, r.id, "segment_text", r.segment_text_enc) ?? "",
  speakerLabels: list(r.speaker_labels) };
  return { id: r.id, status: r.status,
    text: open(s, r.id, "text", r.text_enc) ?? "", evidence,
    suggestedAssignee: open(s, r.id, "suggested_assignee",
      r.suggested_assignee_enc),
    suggestedDue: open(s, r.id, "suggested_due", r.suggested_due_enc),
    assigneeUserId: r.assignee_user_id, dueDate: r.due_date,
    taskId: r.task_id, decidedBy: r.decided_by, decidedAt: r.decided_at,
    edited: r.edited };
}

export async function latestSummary(tx: Db, c: string, meetingId: string)
  : Promise<SummaryRow | null> {
  const [r] = await tx.query<SummaryRow>(
    `SELECT * FROM meeting_summaries WHERE company_id = $1
     AND meeting_id = $2 ORDER BY created_at DESC, id DESC LIMIT 1`,
    [c, meetingId]);
  return r ?? null;
}

export async function summaryView(tx: Db, deps: HandlerDeps,
  r: SummaryRow): Promise<MeetingSummary> {
  const s = await meetingSealer(tx, deps, r.company_id);
  const points = r.points_enc === null ? [] : JSON.parse(s.open(
    "meeting_summaries", "points", r.id, r.points_enc)) as SummaryPoint[];
  const items = await tx.query<ItemRow>(
    `SELECT * FROM meeting_action_items WHERE company_id = $1
     AND summary_id = $2 ORDER BY segment_from, start_ms, id`,
    [r.company_id, r.id]);
  return { id: r.id, meetingId: r.meeting_id, status: r.status, points,
    items: items.map((i) => itemView(s, i)),
    rejectedCount: r.rejected_count, flags: list(r.flags),
    note: SUMMARY_NOTE, model: r.model };
}
