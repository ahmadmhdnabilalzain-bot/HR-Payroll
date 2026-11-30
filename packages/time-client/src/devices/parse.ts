import { ADAPTERS } from "./adapters";
import { badgeKey } from "./fields";
import type {
  DeviceAdapter,
  NormalPunch,
  ParsedLine,
  ParseResult,
} from "./types";

/** At most this many lines in one import (a decision, not a limit of
 * any device). */
export const MAX_IMPORT_LINES = 5000;

const lines = (text: string): string[] => text.replace(/\r\n?/g, "\n")
  .split("\n");

const skip = (l: string): boolean => l.trim() === "" ||
  l.trim().startsWith("#");

/** The family whose format the first readable line has, or null. */
export function detectAdapter(text: string): DeviceAdapter | null {
  const first = lines(text).find((l) => !skip(l));
  if (first === undefined) return null;
  return ADAPTERS.find((a) => a.looks(first)) ?? null;
}

/**
 * Reads pasted or uploaded text with one adapter: each readable line
 * becomes a punch, each other line a line-level error. Blank lines and
 * `#` comments are skipped; a header line is skipped silently.
 */
export function parsePunches(text: string, a: DeviceAdapter)
  : ParseResult {
  const punches: ParsedLine[] = [];
  const errors: ParseResult["errors"] = [];
  lines(text).slice(0, MAX_IMPORT_LINES).forEach((l, i) => {
    if (skip(l)) return;
    const r = a.parseLine(l);
    if (r === null) return;
    if (typeof r === "string") {
      errors.push({ line: i + 1, text: l.trim(), problem: r });
    } else punches.push({ line: i + 1, punch: r });
  });
  return { adapterId: a.id, punches, errors };
}

/** The same punch twice: device, badge (leading zeros aside), time. */
export function punchKey(p: NormalPunch): string {
  return `${p.deviceCode}|${badgeKey(p.badge)}|${p.at}`;
}

export interface Deduped {
  fresh: ParsedLine[];
  /** Lines already kept, or repeated earlier in the same text. */
  duplicates: ParsedLine[];
}

/** Splits parsed lines into new ones and duplicates, against the keys
 * already kept and earlier lines of the same import. */
export function dedupe(parsed: readonly ParsedLine[],
  kept: ReadonlySet<string>): Deduped {
  const seen = new Set(kept);
  const fresh: ParsedLine[] = [];
  const duplicates: ParsedLine[] = [];
  for (const p of parsed) {
    const k = punchKey(p.punch);
    if (seen.has(k)) duplicates.push(p);
    else {
      seen.add(k);
      fresh.push(p);
    }
  }
  return { fresh, duplicates };
}
