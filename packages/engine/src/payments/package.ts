import { add, fils, type Fils } from "../money";
import {
  PaymentError,
  type PackageLine,
  type PackageManifest,
  type PayFile,
  type PayRunRef,
  type PaymentPackage,
} from "./types";

const HEX64 = /^[0-9a-f]{64}$/;

export const sumLines = (lines: readonly PackageLine[]): Fils =>
  lines.reduce((a, l) => add(a, l.fils), fils(0n));

/** The lines must be whole, non-negative, numbered 1..n in order. */
function checkLines(lines: readonly PackageLine[]): void {
  lines.forEach((l, i) => {
    if (l.line !== i + 1 || l.fils < 0n) {
      throw new PaymentError("LINES_DIFFER",
        "The file's lines are not numbered 1 to n with whole amounts");
    }
  });
}

/**
 * Builds the package every channel hands on: the file text unchanged
 * and a manifest of its totals. The totals are read from the file's own
 * lines and must equal the run's: a file whose count or total differs
 * from the run it was made for is refused, never sent.
 */
export function preparePackage(file: PayFile, run: PayRunRef):
  PaymentPackage {
  if (!HEX64.test(file.sha256)) {
    throw new PaymentError("BAD_HASH", "The file hash is not SHA-256 hex");
  }
  checkLines(file.lines);
  const total = sumLines(file.lines);
  if (file.lines.length !== run.count || total !== run.total) {
    throw new PaymentError("TOTALS_DIFFER",
      "The file's count or total differs from the pay run's");
  }
  const manifest: PackageManifest = { runId: run.id, fileName: file.name,
    fileHash: file.sha256, count: file.lines.length, total,
    lines: file.lines.map((l) => ({ line: l.line, fils: l.fils })) };
  return { text: file.text, manifest };
}

/** What the sums need: the count, the total and the numbered lines. */
export type Sums = Pick<PackageManifest, "count" | "total" | "lines">;

/** The lines are numbered 1 to n and add up to the count and total. */
export function checkSums(m: Sums): void {
  checkLines(m.lines);
  if (m.count !== m.lines.length || sumLines(m.lines) !== m.total) {
    throw new PaymentError("BAD_MANIFEST",
      "The stored manifest does not add up");
  }
}

/** A manifest read back from storage must still add up. */
export function checkManifest(m: PackageManifest): void {
  if (!HEX64.test(m.fileHash)) {
    throw new PaymentError("BAD_MANIFEST",
      "The stored manifest does not add up");
  }
  checkSums(m);
}
