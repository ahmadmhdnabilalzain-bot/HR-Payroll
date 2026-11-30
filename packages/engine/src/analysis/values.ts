import { fils, mulDiv, type Fils } from "../money";
import type { Cell, GroupKey, Row } from "./types";
import { bucketDate } from "./dates";

export const isEmpty = (cell: Cell | undefined): boolean =>
  cell === null || cell === undefined || cell === "";

export const isAmountType = (c: { type: string }): boolean =>
  c.type === "number" || c.type === "money";

/** "1,250.5" or "-3" (AED) as fils; null when it is not an amount. */
export function parseFilsText(text: string): bigint | null {
  const t = text.trim().replace(/[,\s]/g, "");
  const m = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(t);
  if (m === null) return null;
  const v = BigInt(m[2] ?? "0") * 100n +
    BigInt((m[3] ?? "").padEnd(2, "0") || "0");
  return m[1] === "-" ? -v : v;
}

/** A money cell as fils; a number is taken as a whole count of fils. */
export function filsOf(cell: Cell | undefined): bigint | null {
  if (typeof cell === "bigint") return cell;
  if (typeof cell === "number" && Number.isFinite(cell)) {
    return BigInt(Math.round(cell));
  }
  return null;
}

/** A number cell as a JS number (a bigint is converted). */
export function numberOf(cell: Cell | undefined): number | null {
  if (typeof cell === "number" && Number.isFinite(cell)) return cell;
  if (typeof cell === "bigint") return Number(cell);
  return null;
}

/** Two decimals, as a plain number (never used for money). */
export const round2 = (n: number): number =>
  Math.round((n + Number.EPSILON) * 100) / 100;

/** Mean of fils, half away from zero (the same as the money rules). */
export const meanFils = (sum: bigint, n: number): Fils =>
  mulDiv(fils(sum), 1n, BigInt(n), "HALF_UP");

/** Orders cells; an empty cell sorts last. Text is compared by locale. */
export function compare(a: Cell | undefined, b: Cell | undefined): number {
  const x = isEmpty(a) ? null : a ?? null;
  const y = isEmpty(b) ? null : b ?? null;
  if (x === null && y === null) return 0;
  if (x === null) return 1;
  if (y === null) return -1;
  if (typeof x === "bigint" && typeof y === "bigint") {
    return x < y ? -1 : x > y ? 1 : 0;
  }
  if (typeof x === "number" && typeof y === "number") return x - y;
  if (typeof x !== "string" && typeof y !== "string") {
    return Number(x) - Number(y);
  }
  return String(x).localeCompare(String(y), "en",
    { numeric: true, sensitivity: "base" });
}

/** The key a row has at one grouping level; empty cells give null. */
export function groupValue(row: Record<string, Cell> | Row, g: GroupKey)
  : string | null {
  const cell = row[g.column] ?? null;
  if (isEmpty(cell)) return null;
  if (g.bucket !== undefined && typeof cell === "string") {
    return bucketDate(cell, g.bucket);
  }
  return String(cell);
}

