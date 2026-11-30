import { EngineError } from "../errors";

/**
 * The canonical text of a document's content, for a tamper-evident
 * seal. The same content gives the same text whatever the order of
 * keys: keys sorted, numbers and big integers as plain strings, empty
 * keys left out. Pure and tested, because a seal's check depends on it
 * never drifting. Instants and dates are passed in as ISO text; hashing
 * lives in the API package, which may use node:crypto.
 *
 * The version is part of what is hashed: a change to how content is
 * gathered gets a new version, and older seals keep being checked under
 * theirs.
 */
export const CANON_VERSION = 1;

export type Canonical =
  | string | boolean | null | Canonical[] | { [key: string]: Canonical };

function unsupported(kind: string): never {
  throw new EngineError("SEAL_UNSUPPORTED_VALUE",
    "A value cannot be written in canonical form", { kind });
}

function scalar(value: unknown): Canonical | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : unsupported("number");
  }
  return undefined;
}

/** A plain, JSON-safe copy: numbers as strings, keys sorted. */
export function normalise(value: unknown): Canonical {
  const plain = scalar(value);
  if (plain !== undefined) return plain;
  if (Array.isArray(value)) return value.map(normalise);
  if (typeof value !== "object") return unsupported(typeof value);
  const out: { [key: string]: Canonical } = {};
  for (const key of Object.keys(value as object).sort()) {
    const v = (value as Record<string, unknown>)[key];
    if (v !== undefined) out[key] = normalise(v);
  }
  return out;
}

/** The canonical text: JSON of the normalised value. */
export function canonicalText(value: unknown): string {
  return JSON.stringify(normalise(value));
}

/** The exact text the content hash is taken over, under a version. */
export function hashInput(value: unknown, version = CANON_VERSION): string {
  return `payroll-seal-v${version}\n${canonicalText(value)}`;
}

export interface Change { path: string; before: string; after: string }

function show(value: Canonical | undefined): string {
  if (value === undefined) return "(none)";
  return typeof value === "string" ? value : JSON.stringify(value);
}

/** Where two snapshots differ, as paths ("lines.2.qty"), at most `limit`. */
export function differences(before: unknown, after: unknown, limit = 20)
  : Change[] {
  const changes: Change[] = [];
  const walk = (a: Canonical | undefined, b: Canonical | undefined,
    path: string) => {
    if (changes.length >= limit) return;
    const objA = a !== null && typeof a === "object";
    const objB = b !== null && typeof b === "object";
    if (objA && objB && Array.isArray(a) === Array.isArray(b)) {
      const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
      for (const key of [...keys].sort()) {
        walk((a as Record<string, Canonical>)[key],
          (b as Record<string, Canonical>)[key],
          path ? `${path}.${key}` : key);
      }
      return;
    }
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      changes.push({ path: path || "(document)", before: show(a),
        after: show(b) });
    }
  };
  walk(normalise(before), normalise(after), "");
  return changes;
}
