import { localToEpoch } from "./time";
import type { WireParams } from "./params";

/**
 * The generic punch-push line format, as pure functions. One punch
 * per line: `code <tab> yyyy-mm-dd hh:mm:ss <tab> status <tab> verify
 * <tab> workcode ...`, between two and sixteen columns. Status and
 * verify are neutral integer codes, kept as sent.
 */
export interface ParsedPunch {
  code: string;
  /** Wall-clock time as sent. */
  localTime: string;
  /** Epoch seconds (UTC), from the explicit offset. */
  at: number;
  statusCode: number | null;
  verifyCode: number | null;
  workCode: string | null;
  rawLine: string;
}

/** Stable reasons a line is refused (wording in messages.ts). */
export type RejectCode = "NEEDS_CODE_AND_TIME" | "BAD_CODE" | "BAD_TIME"
  | "TIME_BEFORE_MIN_YEAR" | "TIME_IN_FUTURE";

export interface RejectedLine {
  line: number;
  text: string;
  code: RejectCode;
  /** Params for the message; values are strings. */
  params: Record<string, string>;
}

export interface PunchBatch {
  punches: ParsedPunch[];
  rejected: RejectedLine[];
  rejectedCount: number;
  /** Lines repeating an earlier line of the batch (same code, time). */
  repeatedInBatch: number;
}

/** Tuning, not a rule: the longest raw line text kept. */
const RAW_KEPT = 500;
/** Tuning, not a rule: the longest rejected text shown. */
const SHOWN_KEPT = 80;

export function optionalInt(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const n = Number(value.trim());
  return Number.isInteger(n) ? n : null;
}

/** Tabs are standard; a few devices pad with spaces. */
function splitLine(line: string): string[] {
  if (line.includes("\t")) return line.split("\t").map((f) => f.trim());
  const m = /^(\S+)\s+(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}(?::\d{2})?)\s*(.*)$/
    .exec(line);
  if (m === null) return [line];
  return [m[1]!, m[2]!.replace(/\s+/, " "),
    ...m[3]!.split(/\s+/).filter(Boolean)];
}

type LineResult = { punch: ParsedPunch } |
  { code: RejectCode; params: Record<string, string> };

function readLine(line: string, offset: number, latest: number,
  p: WireParams): LineResult {
  const [code, time, status, verify, work] = splitLine(line);
  if (!code || time === undefined) {
    return { code: "NEEDS_CODE_AND_TIME", params: {} };
  }
  if (code.length > p.maxCodeLength || !/^[A-Za-z0-9_-]+$/.test(code)) {
    return { code: "BAD_CODE", params: {} };
  }
  const at = localToEpoch(time, offset);
  if (at === null) return { code: "BAD_TIME", params: { time } };
  const year = Number(time.slice(0, 4));
  if (year < p.minYear) {
    return { code: "TIME_BEFORE_MIN_YEAR",
      params: { year: String(p.minYear) } };
  }
  if (at > latest) return { code: "TIME_IN_FUTURE", params: {} };
  return { punch: { code, localTime: time.replace("T", " "), at,
    statusCode: optionalInt(status), verifyCode: optionalInt(verify),
    workCode: work && work !== "0" ? work : null,
    rawLine: line.slice(0, RAW_KEPT) } };
}

/**
 * Reads a pushed batch. `nowEpoch` is passed in; punches later than
 * it plus the pack's tolerance are refused (a clock set wrong).
 */
export function parsePunchBatch(body: string, offsetMinutes: number,
  nowEpoch: number, p: WireParams): PunchBatch {
  const latest = nowEpoch + p.futureToleranceMinutes * 60;
  const out: PunchBatch = { punches: [], rejected: [], rejectedCount: 0,
    repeatedInBatch: 0 };
  const seen = new Set<string>();
  body.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.replace(/^﻿/, "").trim();
    if (line === "") return;
    const r = readLine(line, offsetMinutes, latest, p);
    if ("code" in r) {
      out.rejectedCount += 1;
      if (out.rejected.length < p.maxRejectedKept) {
        out.rejected.push({ line: index + 1, text: line.slice(0, SHOWN_KEPT),
          code: r.code, params: r.params });
      }
      return;
    }
    const key = `${r.punch.code}|${r.punch.at}`;
    if (seen.has(key)) {
      out.repeatedInBatch += 1;
      return;
    }
    seen.add(key);
    out.punches.push(r.punch);
  });
  return out;
}
