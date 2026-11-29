import { EngineError } from "../errors";
import {
  LEDGER_ZERO,
  ledgerAbs,
  ledgerSplit,
  ledgerSub,
  ledgerSum,
  type LedgerFils,
} from "../ledger/money";
import {
  computeDocumentVat,
  type VatDocumentResult,
  type VatLineResult,
} from "./calc";
import type { VatRates } from "./rates";
import { flagsOf, type Proposed, type UnverifiedCode } from "./unverified";

/**
 * What a correction after supply is (DL 62; ER 60). A lower value
 * needs a tax credit note; a higher value needs a new tax invoice for
 * the additional amount; no change needs nothing.
 */
export type AdjustmentKind = "credit-note" | "additional-invoice" | "none";

export interface Adjustment extends Proposed {
  kind: AdjustmentKind;
  /** ER 60(1)(e): the value shown on the invoice, as already adjusted
   * by earlier notes. */
  valueOnInvoice: LedgerFils;
  correctValue: LedgerFils;
  /** Signed: negative on a credit note. */
  difference: LedgerFils;
  /** Tax on the difference, signed, shared to the note's lines. */
  vatOnDifference: LedgerFils;
  /** Signed lines: a credit note's lines are negative. */
  lines: VatLineResult[];
  /** The state after this note; the base of the next one. */
  corrected: VatDocumentResult;
}

function checkBase(base: VatDocumentResult): void {
  for (const l of base.lines) {
    if (l.net < 0n) {
      throw new EngineError("ADJUST_BASE_NEGATIVE",
        "A correction starts from the invoice value, not a credit", {
          id: l.id });
    }
    if (l.treatment === "import") {
      throw new EngineError("ADJUST_IMPORT_UNSUPPORTED",
        "An import line is corrected from the customs statement", {
          id: l.id });
    }
  }
}

function correctedNet(l: VatLineResult,
  nets: Readonly<Record<string, LedgerFils>>): LedgerFils {
  const given = Object.hasOwn(nets, l.id) ? nets[l.id] : undefined;
  const net = given ?? l.net;
  if (net < 0n) {
    throw new EngineError("CREDIT_EXCEEDS_SUPPLY",
      "A corrected value cannot be below zero", { id: l.id });
  }
  return net;
}

function checkIds(base: VatDocumentResult,
  nets: Readonly<Record<string, LedgerFils>>): void {
  const known = new Set(base.lines.map((l) => l.id));
  for (const id of Object.keys(nets)) {
    if (!known.has(id)) {
      throw new EngineError("UNKNOWN_LINE", "No such line to correct",
        { id });
    }
  }
}

/** Tax of a group's difference, split over its lines by |net diff|. */
function shareDifference(ids: readonly string[],
  netDiff: ReadonlyMap<string, LedgerFils>, groupVat: LedgerFils):
  Map<string, LedgerFils> {
  const out = new Map<string, LedgerFils>();
  const weights = ids.map((id) => ledgerAbs(netDiff.get(id)!));
  if (weights.every((w) => w === 0n)) {
    ids.forEach((id) => out.set(id, LEDGER_ZERO));
    return out;
  }
  const parts = ledgerSplit(groupVat, weights);
  ids.forEach((id, i) => out.set(id, parts[i] ?? LEDGER_ZERO));
  return out;
}

function classify(diffs: readonly LedgerFils[]): AdjustmentKind {
  const down = diffs.some((d) => d < 0n);
  const up = diffs.some((d) => d > 0n);
  if (down && up) {
    throw new EngineError("MIXED_ADJUSTMENT",
      "Some lines go down and some up: issue a credit note and a new " +
      "tax invoice separately");
  }
  if (down) return "credit-note";
  return up ? "additional-invoice" : "none";
}

/**
 * The adjustment from `base` to the corrected line values. The tax on
 * the difference is the document tax of the base minus that of the
 * corrected value, per treatment group, so a chain of notes adds to
 * the whole change exactly and a full credit negates the invoice line
 * by line. A later note starts from the value the earlier ones left,
 * which `base.notesApplied` records, so the chain flag cannot be lost
 * (portal text of ER 60(1)(e)).
 */
export function adjustDocument(
  base: VatDocumentResult,
  correctedNets: Readonly<Record<string, LedgerFils>>,
  rates: VatRates,
): Adjustment {
  checkBase(base);
  checkIds(base, correctedNets);
  const fresh = computeDocumentVat(base.lines.map((l) => ({
    id: l.id, treatment: l.treatment, net: correctedNet(l, correctedNets),
  })), rates);
  const netDiff = new Map<string, LedgerFils>(base.lines.map((l, i) =>
    [l.id, ledgerSub(fresh.lines[i]!.net, l.net)]));
  const kind = classify([...netDiff.values()]);
  const corrected = { ...fresh, notesApplied: base.notesApplied +
    (kind === "none" ? 0 : 1) };
  const vatDiff = new Map<string, LedgerFils>();
  for (const g of base.groups) {
    const after = corrected.groups.find((c) => c.treatment === g.treatment);
    const ids = base.lines.filter((l) => l.treatment === g.treatment)
      .map((l) => l.id);
    const d = ledgerSub(after?.vat ?? LEDGER_ZERO, g.vat);
    for (const [id, v] of shareDifference(ids, netDiff, d)) {
      vatDiff.set(id, v);
    }
  }
  const lines = base.lines.map((l) => ({ id: l.id, net: netDiff.get(l.id)!,
    vat: vatDiff.get(l.id)!, treatment: l.treatment }));
  const codes: UnverifiedCode[] = corrected.unverified.map((u) => u.code);
  if (base.notesApplied > 0) codes.push("CREDIT_NOTE_CHAIN_TEXT_PORTAL_ONLY");
  return {
    status: "proposed", kind, corrected, lines,
    valueOnInvoice: base.netTotal, correctValue: corrected.netTotal,
    difference: ledgerSub(corrected.netTotal, base.netTotal),
    vatOnDifference: ledgerSum(lines.map((l) => l.vat)),
    unverified: flagsOf(codes),
  };
}
