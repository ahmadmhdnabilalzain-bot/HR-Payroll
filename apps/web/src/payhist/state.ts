import { checkSwift } from "@payroll/engine";
import { clean } from "../payrun/flow/state";
import {
  fileId,
  historyOf,
  swiftOf,
  type PayHistSlice,
  type StoredRevision,
} from "./model";

/**
 * The reducer for the salary history import and SWIFT codes. HR stores
 * a checked file and may take back their own file; HR saves or clears
 * a SWIFT code whose form is right. A refusal returns the state as it
 * was, so no audit line is written for it.
 */
export type PayHistAction =
  | { type: "ph-store"; rows: StoredRevision[]; by: string; on: string }
  | { type: "ph-unstore"; id: string; by: string; on: string }
  | { type: "ph-swift"; employeeId: string; code: string; by: string;
    on: string };

export const PAY_HIST_ACTIONS = ["ph-store", "ph-unstore",
  "ph-swift"] as const;

type Host = PayHistSlice & { role: string; readOnly: boolean };

const isHr = (s: Host): boolean => !s.readOnly && s.role === "hr";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function goodRow(r: StoredRevision): boolean {
  return r.employeeId !== "" && DAY.test(r.effective) &&
    Number.isSafeInteger(r.basic) && r.basic > 0 &&
    Number.isSafeInteger(r.line) && r.reason.length <= 120;
}

function store<S extends Host>(s: S, rows: StoredRevision[], by: string,
  on: string): S {
  const h = s.payHist;
  const keys = rows.map((r) => `${r.employeeId}|${r.effective}`);
  const taken = rows.some((r) => historyOf(h, r.employeeId)
    .some((x) => x.effective === r.effective));
  if (rows.length === 0 || !rows.every(goodRow) || taken ||
    new Set(keys).size !== keys.length) return s;
  return { ...s, payHist: { ...h, seq: h.seq + 1, files: [...h.files,
    { id: fileId(h.seq), rows, stored: { by, on }, undone: null }] } };
}

export function reducePayHist<S extends Host>(s: S, a: PayHistAction): S {
  if (!isHr(s)) return s;
  const h = s.payHist;
  switch (a.type) {
    case "ph-store": return store(s, a.rows, a.by, a.on);
    case "ph-unstore": {
      const f = h.files.find((x) => x.id === a.id);
      if (f === undefined || f.undone !== null || f.stored.by !== a.by) {
        return s;
      }
      return { ...s, payHist: { ...h, files: h.files.map((x) =>
        x.id === a.id ? { ...x, undone: { by: a.by, on: a.on } } : x) } };
    }
    case "ph-swift": {
      const code = clean(a.code, 20).replace(/\s+/g, "").toUpperCase();
      if (a.employeeId === "" || code === swiftOf(h, a.employeeId)) return s;
      if (code !== "" && checkSwift(code).problems.length > 0) return s;
      return { ...s, payHist: { ...h, swift: [...h.swift, {
        employeeId: a.employeeId, code, by: a.by, on: a.on }] } };
    }
  }
}
