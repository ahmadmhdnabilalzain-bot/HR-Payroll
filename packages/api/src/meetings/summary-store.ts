import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import {
  normalizeQuote,
  validateExtraction,
  type Accepted,
  type Extraction,
} from "./extract";
import { jobAudit } from "./jobs-common";
import type { PromptSegment } from "./prompt";
import type { SummaryRow } from "./summary-rows";
import type { StoredSegment } from "./transcript-rows";
import { meetingSealer, type MeetingSealer } from "./view";

export interface Prepared {
  summary: SummaryRow;
  /** The real segments (stored, never sent). */
  segs: StoredSegment[];
  /** What the model saw: placeholders for names and numbers. */
  pseudo: PromptSegment[];
  restore: (s: string) => string;
  speakerNames: Map<string, string>;
  prompt: { system: string; user: string };
  notify: string[];
}

/**
 * Accepted lines carry the real words again: text, quote and the
 * suggestion are restored, the cited text and labels come from the
 * stored segments, and the restored quote must still be found there.
 */
function restoreAll(p: Prepared, x: Extraction): Extraction {
  const back = (a: Accepted): Accepted | null => {
    const cited = p.segs.slice(a.segmentFrom, a.segmentTo + 1);
    const segmentText = cited.map((s) => s.text).join(" ");
    const quote = normalizeQuote(p.restore(a.quote));
    if (!normalizeQuote(segmentText).includes(quote)) return null;
    return { ...a, quote, segmentText, text: p.restore(a.text),
      speakerLabels: [...new Set(cited.map((s) => s.label))],
      suggestedAssignee: a.suggestedAssignee === null ? null
        : p.restore(a.suggestedAssignee),
      suggestedDue: a.suggestedDue === null ? null
        : p.restore(a.suggestedDue) };
  };
  const keep = (list: Accepted[], kind: "point" | "item") =>
    list.flatMap((a) => {
      const r = back(a);
      if (r === null) x.rejected.push({ kind, reason: "QUOTE_NOT_FOUND" });
      return r === null ? [] : [r];
    });
  return { ...x, points: keep(x.points, "point"),
    items: keep(x.items, "item") };
}

const evidence = (a: Accepted) => ({ quote: a.quote,
  segmentFrom: a.segmentFrom, segmentTo: a.segmentTo, startMs: a.startMs,
  endMs: a.endMs, segmentText: a.segmentText,
  speakerLabels: a.speakerLabels });

async function insertItem(tx: Db, deps: HandlerDeps, s: MeetingSealer,
  sum: SummaryRow, a: Accepted): Promise<void> {
  const id = deps.newId();
  const seal = (col: string, v: string | null) =>
    v === null ? null : s.seal("meeting_action_items", col, id, v);
  await tx.query(
    `INSERT INTO meeting_action_items (id, company_id, meeting_id,
       summary_id, status, text_enc, quote_enc, segment_text_enc,
       segment_from, segment_to, start_ms, end_ms, speaker_labels,
       suggested_assignee_enc, suggested_due_enc, edited, created_at)
     VALUES ($1, $2, $3, $4, 'proposed', $5, $6, $7, $8, $9, $10, $11,
       $12::text[], $13, $14, false, $15)`,
    [id, sum.company_id, sum.meeting_id, sum.id, seal("text", a.text),
      seal("quote", a.quote), seal("segment_text", a.segmentText),
      a.segmentFrom, a.segmentTo, a.startMs, a.endMs,
      `{${a.speakerLabels.map((l) => JSON.stringify(l)).join(",")}}`,
      seal("suggested_assignee", a.suggestedAssignee),
      seal("suggested_due", a.suggestedDue), deps.now().toISOString()]);
}

/**
 * Stores what passed validation as `proposed` (never assigned) and
 * marks the summary done. A run that yields nothing is done with
 * NOTHING_ACCEPTED, never retried (retrying invites invention).
 */
export async function storeExtraction(tx: Db, deps: HandlerDeps,
  p: Prepared, text: string, model: string): Promise<{ startsAt: string }> {
  const sum = p.summary;
  const x = restoreAll(p, validateExtraction(text, p.pseudo,
    p.speakerNames));
  const flags = x.points.length + x.items.length === 0
    ? [...x.flags, "NOTHING_ACCEPTED"] : x.flags;
  const s = await meetingSealer(tx, deps, sum.company_id);
  const points = x.points.map((a) => ({ id: deps.newId(), text: a.text,
    evidence: evidence(a) }));
  for (const a of x.items) await insertItem(tx, deps, s, sum, a);
  await tx.query(
    `UPDATE meeting_summaries SET status = 'done', points_enc = $3,
       rejected_count = $4, flags = $5::text[], model = $6,
       completed_at = $7, lease_until = NULL
     WHERE company_id = $1 AND id = $2`,
    [sum.company_id, sum.id, s.seal("meeting_summaries", "points", sum.id,
      JSON.stringify(points)), x.rejected.length, `{${flags.join(",")}}`,
    model, deps.now().toISOString()]);
  await jobAudit(tx, deps, sum.company_id, "meeting.summary-completed",
    sum.meeting_id, { pointCount: points.length,
      actionItemCount: x.items.length, rejectedCount: x.rejected.length });
  const [m] = await tx.query<{ starts_at: string }>(
    "SELECT starts_at FROM meetings WHERE company_id = $1 AND id = $2",
    [sum.company_id, sum.meeting_id]);
  return { startsAt: m!.starts_at };
}
