/**
 * Pure (Rulings 18, 21, 22). Retention runs from the meeting's end;
 * a consent withdrawal erases the recording and all made from it.
 */
export interface PurgeKinds {
  recording: boolean;
  transcript: boolean;
  summary: boolean;
  items: boolean;
}

export function purgeDueAt(endedAt: string, retentionDays: number): string {
  return new Date(Date.parse(endedAt) + retentionDays * 86_400_000)
    .toISOString();
}

export function whatToPurge(m: { endedAt: string | null; startsAt: string;
  durationMinutes: number; now: string; retentionDays: number | null;
  eraseRequested: { recording: boolean; transcript: boolean;
    summary: boolean } }): PurgeKinds {
  const end = m.endedAt ?? new Date(Date.parse(m.startsAt) +
    m.durationMinutes * 60_000).toISOString();
  const due = m.retentionDays !== null &&
    Date.parse(m.now) >= Date.parse(purgeDueAt(end, m.retentionDays));
  if (due) return { recording: true, transcript: true, summary: true,
    items: true };
  const e = m.eraseRequested;
  return { recording: e.recording,
    transcript: e.recording || e.transcript,
    summary: e.recording || e.transcript || e.summary,
    items: e.recording || e.transcript || e.summary };
}
