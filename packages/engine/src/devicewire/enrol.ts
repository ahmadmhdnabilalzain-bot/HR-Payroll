import type { WireParams } from "./params";

/** Enrolment records of the generic format; templates never kept. */
export interface EnrolledUser {
  code: string;
  name: string | null;
  card: string | null;
  privilege: string | null;
  rawLine: string;
}

export interface EnrolBatch {
  users: EnrolledUser[];
  /** Administrator operation records. */
  operations: number;
  /** Biometric records: counted only, never stored. */
  biometricRecords: number;
  other: number;
}

/** "PIN=982<tab>Name=Sam" as a field map. */
export function parseFields(text: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const part of text.split("\t")) {
    const at = part.indexOf("=");
    if (at <= 0) continue;
    fields[part.slice(0, at).trim()] = part.slice(at + 1).trim();
  }
  return fields;
}

/** One user line, with or without a USER tag. */
export function parseUserLine(line: string, p: WireParams):
  EnrolledUser | null {
  const f = parseFields(line.replace(/^USER\s+/, ""));
  const code = f.PIN?.trim();
  if (!code || code.length > p.maxCodeLength) return null;
  const card = f.Card && f.Card !== "0" ? f.Card : null;
  const kept = [`PIN=${code}`, f.Name ? `Name=${f.Name}` : null,
    card ? `Card=${card}` : null, f.Pri ? `Pri=${f.Pri}` : null];
  return { code, name: f.Name || null, card, privilege: f.Pri ?? null,
    rawLine: kept.filter(Boolean).join("\t") };
}

/** Reads a batch of enrolment, operation and biometric lines. */
export function parseEnrolBatch(body: string, p: WireParams): EnrolBatch {
  const out: EnrolBatch = { users: [], operations: 0, biometricRecords: 0,
    other: 0 };
  const tags = new RegExp(`^(${p.biometricTags.join("|")})\\b`);
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "") continue;
    if (line.startsWith(p.adminTag)) out.operations += 1;
    else if (tags.test(line)) out.biometricRecords += 1;
    else if (/^(USER\s+)?PIN=/.test(line)) {
      const user = parseUserLine(line, p);
      if (user) out.users.push(user);
      else out.other += 1;
    } else out.other += 1;
  }
  return out;
}
