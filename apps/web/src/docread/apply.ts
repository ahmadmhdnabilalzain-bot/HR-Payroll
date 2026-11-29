import { parseFils } from "./money";
import type { Values } from "./docread-state";
import type { ReadLine } from "./types";

/**
 * Turning a reading into what a target's own flow takes. Pure helpers:
 * the screens dispatch the existing actions with what these return.
 */
export type FeeKind = "government" | "service" | "typing";

/** Which PRO fee a printed line belongs to, by its words only. */
export function feeKindOf(description: string): FeeKind {
  if (/government|immigration|stamp|at cost|authority/i
    .test(description)) return "government";
  if (/typing|courier|delivery|submission|translation/i
    .test(description)) return "typing";
  return "service";
}

/** The three PRO fees from the lines (net of VAT), in fils. */
export function proFees(lines: readonly ReadLine[], subtotal: string)
  : Record<FeeKind, bigint> | null {
  const out: Record<FeeKind, bigint> = { government: 0n, service: 0n,
    typing: 0n };
  if (lines.length === 0) {
    const t = parseFils(subtotal);
    if (t === null) return null;
    out.service = t;
    return out;
  }
  for (const l of lines) {
    const a = parseFils(l.amount);
    if (a === null) return null;
    out[feeKindOf(l.description)] += a;
  }
  return out;
}

const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g,
  "");

/** The seeded fine a notice belongs to: by notice number. */
export function findFine<F extends { id: string; number: string }>(
  fines: readonly F[], v: Values): F | null {
  const n = norm(v.noticeNumber ?? "");
  return n === "" ? null : fines.find((f) => norm(f.number) === n) ?? null;
}

export interface RowLike { id: string; kind: string; holderName: string;
  employeeId: string | null }

const KIND_OF: Record<string, string> = { "Residence visa":
  "residence-visa", "Emirates ID": "emirates-id", "Labour card":
  "labour-card", Passport: "passport" };

/** The expiry row an identity paper belongs to: holder and kind. */
export function findRow<R extends RowLike>(rows: readonly R[], v: Values)
  : R | null {
  const kind = KIND_OF[v.docType ?? ""];
  const who = norm(v.holder ?? "");
  if (kind === undefined || who === "") return null;
  return rows.find((r) => r.kind === kind && r.employeeId !== null &&
    norm(r.holderName) === who) ?? null;
}

/** The text of the draft's fields for a list row: no amounts. */
export const sizeText = (n: number): string => n < 1024 ? `${n} B`
  : n < 1048576 ? `${Math.round(n / 1024)} KB`
    : `${(n / 1048576).toFixed(1)} MB`;
