import { createHash } from "node:crypto";
import { fieldAt, parseSif } from "@payroll/wps";
import {
  fils,
  parseAed,
  type Fils,
  type PackageLine,
} from "@payroll/engine";

/**
 * What the file says about itself, read from its own text: the amount
 * of every employee record (fixed plus variable), in file order from 1,
 * and the control record's count and total. These are the figures a
 * package is checked against; the run's own stored total is the other
 * side, so the two are independent.
 */
export interface FileFigures {
  lines: PackageLine[];
  scrCount: number;
  scrTotal: Fils;
}

const sha = (text: string): string =>
  createHash("sha256").update(text, "utf8").digest("hex");

export const fileHashOf = sha;

/** Throws nothing for a clean file; a malformed amount is a refusal. */
export function readFigures(text: string): FileFigures {
  const { records } = parseSif(text);
  const lines: PackageLine[] = [];
  let scrCount = -1;
  let scrTotal = fils(-1n);
  for (const r of records) {
    if (r.type === "EDR") {
      lines.push({ line: lines.length + 1,
        fils: fils(parseAed(fieldAt(r, 8)) + parseAed(fieldAt(r, 9))) });
    } else if (r.type === "SCR") {
      scrCount = Number(fieldAt(r, 7));
      scrTotal = parseAed(fieldAt(r, 8));
    }
  }
  return { lines, scrCount, scrTotal };
}
