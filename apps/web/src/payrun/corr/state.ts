import { cleanReason, isDeclineReason } from "../../demo/decline-reason";
import { seatOfSession } from "../flow/model";
import { clean } from "../flow/state";
import type { ChainId } from "../flow/chain";
import { nextStep } from "../flow/chain";
import {
  effectsOf,
  isLast,
  whyNotCreate,
  whyNotDecline,
  whyNotSign,
  whyNotVoid,
  type CorrDir,
  type CorrKind,
  type Correction,
  type LineInput,
  type PayCorr,
  type PayCorrSlice,
} from "./model";

/**
 * The corrections' reducer. Who may act is read from the signed-in
 * seat; the screens pass the person, the demo's day and what the run
 * and its file look like now (they live in other slices). A refused
 * step returns the state untouched, except an attempt to change a file
 * that already exists, which is kept (and audited) with its code.
 */
export interface CorrLineAction {
  employee: string;
  kind: CorrKind;
  dir: CorrDir;
  fils: number;
  onFile: boolean;
  note: string;
}

export type PayCorrAction =
  | { type: "pc-create"; run: string; chain: ChainId; by: string;
    on: string; reason: string; lines: CorrLineAction[];
    signedOff: boolean; fileOut: boolean; known: string[] }
  | { type: "pc-sign"; id: string; by: string; on: string;
    code: boolean; signedOff: boolean; fileOut: boolean }
  | { type: "pc-decline"; id: string; by: string; on: string;
    reason: string }
  | { type: "pc-void"; id: string; by: string; on: string };

export const PAYCORR_TYPES = ["pc-create", "pc-sign", "pc-decline",
  "pc-void"] as const;

type Host = PayCorrSlice & { role: string; readOnly: boolean;
  seatGrants: readonly string[] };

const swap = <S extends Host>(s: S, f: Partial<PayCorr>): S =>
  ({ ...s, payCorr: { ...s.payCorr, ...f } });

const put = (items: Correction[], c: Correction): Correction[] =>
  items.map((x) => x.id === c.id ? c : x);

const cleanLine = (l: CorrLineAction): LineInput => ({ ...l,
  note: clean(l.note, 200) });

export function reducePayCorr<S extends Host>(s: S, a: PayCorrAction): S {
  const p = s.payCorr;
  const seat = seatOfSession(s);
  if (a.type === "pc-create") {
    const lines = a.lines.map(cleanLine);
    const why = whyNotCreate({ seat, signedOff: a.signedOff,
      fileOut: a.fileOut, known: a.known, lines, reason: clean(a.reason,
        500) });
    const id = `pcorr-${p.next}`;
    if (why === "CORRECTION_FILE_ISSUED") {
      return swap(s, { next: p.next + 1, refused: [...p.refused,
        { by: a.by, on: a.on, code: why, correction: id }] });
    }
    if (why !== null || s.readOnly) return s;
    const steps = a.chain === "hr-finance-gm" ? 3 : 2;
    const signs = Array.from({ length: steps }, (_, i) => i === 0
      ? { by: a.by, on: a.on, code: false } : null);
    const c: Correction = { id, run: a.run, status: "draft",
      reason: clean(a.reason, 500), chain: a.chain, signs,
      lines: lines.map((l, i) => ({ ...l, id: `${id}-l${i + 1}` })),
      decidedBy: null, decidedOn: null, declineReason: null, effects: [] };
    return swap(s, { items: [c, ...p.items], next: p.next + 1 });
  }
  const c = p.items.find((x) => x.id === a.id);
  if (c === undefined || s.readOnly) return s;
  if (a.type === "pc-sign") {
    const why = whyNotSign(c, { person: a.by, seat, signedOff: a.signedOff,
      fileOut: a.fileOut, code: a.code });
    const step = nextStep(c.signs);
    if (why === "CORRECTION_FILE_ISSUED" && step !== null) {
      return swap(s, { refused: [...p.refused, { by: a.by, on: a.on,
        code: why, correction: c.id }] });
    }
    if (why !== null || step === null) return s;
    const signs = c.signs.map((x, i) => i === step
      ? { by: a.by, on: a.on, code: isLast(c, step) && a.code } : x);
    const done = nextStep(signs) === null;
    const next: Correction = { ...c, signs, ...(done ? {
      status: "signed-off" as const, decidedBy: a.by, decidedOn: a.on,
      effects: effectsOf(c) } : {}) };
    return swap(s, { items: put(p.items, next) });
  }
  // The one rule for a decline: no valid reason, no decline.
  if (a.type === "pc-decline" && !isDeclineReason(a.reason)) return s;
  const bad = a.type === "pc-decline" ? whyNotDecline(c, { seat })
    : whyNotVoid(c, { person: a.by, seat });
  if (bad !== null) return s;
  return swap(s, { items: put(p.items, { ...c, decidedBy: a.by,
    decidedOn: a.on, status: a.type === "pc-decline" ? "declined"
      : "void", declineReason: a.type === "pc-decline"
      ? cleanReason(a.reason) : c.declineReason }) });
}
