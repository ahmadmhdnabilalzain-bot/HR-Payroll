import { createHash } from "node:crypto";

/**
 * The canonical form of a document's content for electronic signatures, and its SHA-256. The same
 * content always gives the same text whatever the order of keys or how numbers were loaded:
 * keys sorted, decimals as plain strings, dates as ISO text, undefined left out. Pure and tested
 * (canonical.test.ts), because a signature's tamper check depends on it never drifting.
 *
 * The version is part of what is hashed: a change to how content is gathered gets a new version,
 * and older signatures keep being checked under theirs.
 */

export const CANON_VERSION = 1;

export type Canonical = string | number | boolean | null | Canonical[] | { [key: string]: Canonical };

/** Prisma Decimal and anything else with a decimal `toFixed`/`toString`. */
function isDecimal(value: object): value is { toString(): string } {
  return "d" in value && "e" in value && "s" in value && typeof (value as { toFixed?: unknown }).toFixed === "function";
}

/** A plain, JSON-safe copy with dates and decimals as strings, numbers normalised, keys sorted. */
export function normalise(value: unknown): Canonical {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : null;
  if (typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return value.map(normalise);
  if (typeof value === "object") {
    if (isDecimal(value)) return trimDecimal(value.toString());
    const out: { [key: string]: Canonical } = {};
    for (const key of Object.keys(value as object).sort()) {
      const v = (value as Record<string, unknown>)[key];
      if (v !== undefined) out[key] = normalise(v);
    }
    return out;
  }
  return null;
}

/** "12.50" and "12.5" are the same amount: trailing zeros after the point are removed. */
function trimDecimal(text: string): string {
  return text.includes(".") ? text.replace(/0+$/, "").replace(/\.$/, "") : text;
}

/** The canonical text: JSON of the normalised value (keys already sorted). */
export function canonicalText(value: unknown): string {
  return JSON.stringify(normalise(value));
}

/** SHA-256 (hex) of the canonical content under a version. */
export function contentHash(value: unknown, version = CANON_VERSION): string {
  return createHash("sha256").update(`manar-esig-v${version}\n${canonicalText(value)}`, "utf8").digest("hex");
}

export type Change = { path: string; before: string; after: string };

function show(value: Canonical | undefined): string {
  if (value === undefined) return "(none)";
  return typeof value === "string" ? value : JSON.stringify(value);
}

/** Where two snapshots differ, as readable paths ("lines.2.qty"), at most `limit` of them. */
export function differences(before: unknown, after: unknown, limit = 20): Change[] {
  const changes: Change[] = [];
  const walk = (a: Canonical | undefined, b: Canonical | undefined, path: string) => {
    if (changes.length >= limit) return;
    const objA = a !== null && typeof a === "object";
    const objB = b !== null && typeof b === "object";
    if (objA && objB && Array.isArray(a) === Array.isArray(b)) {
      const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
      for (const key of [...keys].sort()) {
        walk((a as Record<string, Canonical>)[key], (b as Record<string, Canonical>)[key], path ? `${path}.${key}` : key);
      }
      return;
    }
    if (JSON.stringify(a) !== JSON.stringify(b)) changes.push({ path: path || "(document)", before: show(a), after: show(b) });
  };
  walk(normalise(before), normalise(after), "");
  return changes;
}
