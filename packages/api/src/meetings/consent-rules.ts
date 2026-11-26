import type { ConsentPurpose } from "@payroll/contract";

/**
 * Pure (Rulings 2 to 4, 13). The current consent is the latest row
 * per person and purpose; no row means no.
 */
export type Purposes = Record<ConsentPurpose, boolean>;

export interface ConsentRow {
  user_id: string;
  purpose: ConsentPurpose;
  action: "granted" | "withdrawn";
}

const NONE = (): Purposes =>
  ({ record: false, transcribe: false, summarise: false });

/** Rows must come in the order they were written (oldest first). */
export function currentConsent(rows: readonly ConsentRow[])
  : Map<string, Purposes> {
  const out = new Map<string, Purposes>();
  for (const r of rows) {
    const p = out.get(r.user_id) ?? NONE();
    p[r.purpose] = r.action === "granted";
    out.set(r.user_id, p);
  }
  return out;
}

export function purposesOf(consent: Map<string, Purposes>, userId: string)
  : Purposes {
  return consent.get(userId) ?? NONE();
}

/** The people among `userIds` who have not agreed to `purpose`. */
export function missingFor(purpose: ConsentPurpose,
  userIds: readonly string[], consent: Map<string, Purposes>): string[] {
  return userIds.filter((u) => !purposesOf(consent, u)[purpose]);
}

export type StartCheck = { ok: true } | { ok: false;
  code: "RECORDING_MODE_OFF" | "RECORDING_CONSENT_MISSING";
  missing: string[] };

/** One person's no means no recording while they are in (Ruling 4). */
export function canStartRecording(a: { mode: "off" | "with-consent";
  admittedUserIds: readonly string[]; consent: Map<string, Purposes> })
  : StartCheck {
  if (a.mode === "off") {
    return { ok: false, code: "RECORDING_MODE_OFF", missing: [] };
  }
  const missing = missingFor("record", a.admittedUserIds, a.consent);
  return missing.length === 0 ? { ok: true }
    : { ok: false, code: "RECORDING_CONSENT_MISSING", missing };
}

/** Nobody without recording consent enters while it runs (Ruling 13). */
export function admissionBlocked(a: { recordingActive: boolean;
  userConsent: Purposes }): boolean {
  return a.recordingActive && !a.userConsent.record;
}
