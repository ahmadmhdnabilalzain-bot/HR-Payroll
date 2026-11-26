import { emitEvent } from "../channels/events";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { Enter } from "../http/context";
import { missingFor } from "./consent-rules";
import { inTenant, jobAudit, meetingCompanies } from "./jobs-common";
import { EXTRACTION_SCHEMA, buildExtractionPrompt } from "./prompt";
import { pseudonymise } from "./pseudonymise";
import { meetingConsent, toRow, type RecordingRow } from "./recording-rows";
import { storeExtraction, type Prepared } from "./summary-store";
import type { SummaryRow } from "./summary-rows";
import {
  storedSegments,
  type TranscriptRow,
} from "./transcript-rows";

const LEASE_MS = 300_000;
const MAX_ATTEMPTS = 3;

type In = <T>(fn: (tx: Db) => Promise<T>) => Promise<T>;
export interface SummariseResult { done: number; failed: number;
  retried: number }

async function claim(t: In, deps: HandlerDeps, c: string, limit: number)
  : Promise<SummaryRow[]> {
  const now = deps.now();
  return t((tx) => tx.query<SummaryRow>(
    `UPDATE meeting_summaries SET status = 'running',
       attempts = attempts + 1, lease_until = $3
     WHERE company_id = $1 AND id IN (SELECT id FROM meeting_summaries
       WHERE company_id = $1 AND erase_requested_at IS NULL
         AND status IN ('queued', 'running')
         AND (lease_until IS NULL OR lease_until < $2)
       ORDER BY created_at, id LIMIT $4 FOR UPDATE SKIP LOCKED)
     RETURNING *`, [c, now.toISOString(),
      new Date(now.getTime() + LEASE_MS).toISOString(), limit]));
}

export async function failSummary(tx: Db, deps: HandlerDeps,
  s: SummaryRow, code: string): Promise<void> {
  await tx.query("UPDATE meeting_summaries SET status = 'failed', " +
    "lease_until = NULL WHERE company_id = $1 AND id = $2",
  [s.company_id, s.id]);
  await jobAudit(tx, deps, s.company_id, "meeting.summary-failed",
    s.meeting_id, { failureCode: code });
}

interface Person { user_id: string; display_name: string;
  status: string }

/** Everyone ever in the meeting (their names are masked). */
async function people(tx: Db, c: string, meetingId: string)
  : Promise<Person[]> {
  return tx.query<Person>(
    `SELECT p.user_id, u.display_name, p.status
     FROM meeting_participants p JOIN users u ON u.id = p.user_id
     WHERE p.company_id = $1 AND p.meeting_id = $2 ORDER BY p.user_id`,
    [c, meetingId]);
}

/** Consent again, the segments, and the placeholders for every name. */
async function prepare(tx: Db, deps: HandlerDeps, s: SummaryRow)
  : Promise<Prepared | null> {
  const [t] = await tx.query<TranscriptRow>(
    "SELECT * FROM meeting_transcripts WHERE company_id = $1 AND id = $2",
    [s.company_id, s.transcript_id]);
  const [r] = await tx.query<RecordingRow>(
    "SELECT * FROM meeting_recordings WHERE company_id = $1 AND id = $2",
    [s.company_id, t!.recording_id]);
  const consent = await meetingConsent(tx, s.company_id, s.meeting_id);
  if (t!.status !== "done" || missingFor("summarise",
    toRow(r!).participant_user_ids, consent).length > 0) {
    await failSummary(tx, deps, s, "CONSENT_WITHDRAWN");
    return null;
  }
  const segs = await storedSegments(tx, deps, t!);
  const ps = await people(tx, s.company_id, s.meeting_id);
  const p = pseudonymise(segs.map((x) => x.text),
    ps.map((x) => x.display_name));
  const token = new Map(ps.map((x, i) => [x.user_id, p.people[i]!]));
  const labelOf = (l: string) => {
    const u = t!.speaker_map?.[l];
    return u ? token.get(u) ?? l : l;
  };
  const pseudo = segs.map((x, i) => ({ ...x, text: p.texts[i]!,
    label: labelOf(x.label) }));
  return { summary: s, segs, pseudo, restore: p.restore,
    speakerNames: new Map(pseudo.map((x) => [x.label, x.label])),
    prompt: buildExtractionPrompt(pseudo, p.people),
    notify: ps.filter((x) => x.status !== "removed")
      .map((x) => x.user_id) };
}

async function runOne(t: In, deps: HandlerDeps, s: SummaryRow,
  out: SummariseResult): Promise<void> {
  const prep = await t((tx) => prepare(tx, deps, s));
  if (prep === null) {
    out.failed += 1;
    return;
  }
  // Outside any transaction; the prompt and the output are never
  // logged or stored raw.
  const res = await deps.meetings.language.complete({ ...prep.prompt,
    jsonSchema: EXTRACTION_SCHEMA, maxOutputTokens: 8000 });
  if (res.status === "ok") {
    await t(async (tx) => {
      const n = await storeExtraction(tx, deps, prep, res.text, res.model);
      await emitEvent({ tx, deps, companyId: s.company_id }, {
        type: "meeting.items-ready", meetingId: s.meeting_id,
        userIds: prep.notify, startsAt: n.startsAt });
    });
    out.done += 1;
    return;
  }
  const last = res.status === "not-configured" || !res.retryable ||
    s.attempts >= MAX_ATTEMPTS;
  await t((tx) => last ? failSummary(tx, deps, s, res.status === "failed"
    ? "PROVIDER_FAILED" : "NOT_CONFIGURED")
    : tx.query("UPDATE meeting_summaries SET status = 'queued', " +
      "lease_until = NULL WHERE company_id = $1 AND id = $2",
    [s.company_id, s.id]).then(() => undefined));
  out[last ? "failed" : "retried"] += 1;
}

/** `main.ts jobs`: drafts the notes the organisers asked for. */
export async function runExtractions(enter: Enter, deps: HandlerDeps,
  limit = 3): Promise<SummariseResult> {
  const out: SummariseResult = { done: 0, failed: 0, retried: 0 };
  for (const c of await meetingCompanies(enter)) {
    const t = inTenant(enter, c);
    for (const s of await claim(t, deps, c, limit)) {
      await runOne(t, deps, s, out);
    }
  }
  return out;
}
