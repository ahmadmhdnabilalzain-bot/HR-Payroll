/**
 * Past salary revisions imported from files, and the SWIFT code on
 * each person's bank record (LEDGER 24da row 37). The history is a
 * record beside pay: nothing here changes today's basic, the pay run
 * or its totals. Money is whole fils in a safe integer (the state is
 * kept as JSON).
 */
export interface StoredRevision {
  employeeId: string;
  effective: string;
  basic: number;
  reason: string;
  /** The file's row, so a figure can say where it came from. */
  line: number;
}

export interface Stamp { by: string; on: string }

export interface RevisionFile {
  id: string;
  rows: StoredRevision[];
  stored: Stamp;
  undone: Stamp | null;
}

/** A change to a SWIFT code: a code saved, or "" when cleared. */
export interface SwiftChange extends Stamp {
  employeeId: string;
  code: string;
}

export interface PayHistSlice {
  payHist: {
    files: RevisionFile[];
    swift: SwiftChange[];
    seq: number;
  };
}

export const PAY_HIST_INITIAL: PayHistSlice = {
  payHist: { files: [], swift: [], seq: 1 },
};

export const fileId = (n: number): string =>
  `RH-${String(n).padStart(4, "0")}`;

/** A person's stored history, oldest first, with the file it is in. */
export function historyOf(h: PayHistSlice["payHist"], id: string)
  : (StoredRevision & { file: string })[] {
  return h.files.filter((f) => f.undone === null)
    .flatMap((f) => f.rows.filter((r) => r.employeeId === id)
      .map((r) => ({ ...r, file: f.id })))
    .sort((a, b) => a.effective.localeCompare(b.effective));
}

/** Everyone with a stored history. */
export function peopleWithHistory(h: PayHistSlice["payHist"]): string[] {
  return [...new Set(h.files.filter((f) => f.undone === null)
    .flatMap((f) => f.rows.map((r) => r.employeeId)))].sort();
}

/** The SWIFT code on a person's record now ("" when none). */
export function swiftOf(h: PayHistSlice["payHist"], id: string): string {
  return h.swift.filter((x) => x.employeeId === id).at(-1)?.code ?? "";
}
