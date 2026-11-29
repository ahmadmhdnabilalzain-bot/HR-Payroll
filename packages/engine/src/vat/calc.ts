import { EngineError } from "../errors";
import {
  LEDGER_ZERO,
  ledgerAbs,
  ledgerAdd,
  ledgerMulDiv,
  ledgerSplit,
  ledgerSum,
  type LedgerFils,
} from "../ledger/money";
import { TAX_TREATMENTS, type DecidedTreatment } from "../ledger/treatment";
import type { VatRates } from "./rates";
import { flagsOf, type Proposed, type UnverifiedCode } from "./unverified";

/** Basis points per whole: a rate of 500 is five hundredths. */
const BPS = 10000n;

export interface VatLineInput {
  id: string;
  /** Signed net in fils; a credit note line is negative. */
  net: LedgerFils;
  treatment: DecidedTreatment;
  /** Required for an import (entered from customs); else absent. */
  enteredVat?: LedgerFils;
}

export interface VatLineResult {
  id: string;
  net: LedgerFils;
  vat: LedgerFils;
  treatment: DecidedTreatment;
}

export interface VatGroupResult {
  treatment: DecidedTreatment;
  net: LedgerFils;
  vat: LedgerFils;
}

export interface VatDocumentResult extends Proposed {
  lines: VatLineResult[];
  groups: VatGroupResult[];
  netTotal: LedgerFils;
  /** Tax shown on the document (standard lines). */
  vatCharged: LedgerFils;
  /** Tax the taxable person accounts for to itself (reverse charge). */
  vatSelfAssessed: LedgerFils;
  /** Tax entered from the customs statement (import lines). */
  vatImport: LedgerFils;
  /** Net plus the tax shown on the document. */
  gross: LedgerFils;
  /** Credit or additional notes already applied to reach this state. */
  notesApplied: number;
}

const invalid = (code: string, message: string, id: string): never => {
  throw new EngineError(code, message, { id });
};

function checkLine(line: VatLineInput): void {
  const entered = line.enteredVat;
  if (line.treatment === "import") {
    if (entered === undefined) {
      invalid("IMPORT_VAT_NOT_ENTERED",
        "An import line carries the tax from the customs statement",
        line.id);
    }
  } else if (entered !== undefined) {
    invalid("ENTERED_VAT_NOT_ALLOWED",
      "Only an import line takes an entered tax amount", line.id);
  }
}

function checkSigns(lines: readonly VatLineInput[]): void {
  const pos = lines.some((l) => l.net > 0n);
  const neg = lines.some((l) => l.net < 0n);
  if (pos && neg) {
    throw new EngineError("MIXED_SIGNS",
      "Lines of one treatment group must all add or all subtract");
  }
}

/** Tax of one rated group: round once, then share by largest remainder. */
function rateGroup(lines: readonly VatLineInput[], bps: bigint,
  rates: VatRates): { vats: LedgerFils[]; net: LedgerFils; vat: LedgerFils } {
  checkSigns(lines);
  const net = ledgerSum(lines.map((l) => l.net));
  const vat = ledgerMulDiv(net, bps, BPS, rates.rounding);
  if (net === LEDGER_ZERO) {
    return { vats: lines.map(() => LEDGER_ZERO), net, vat };
  }
  const weights = lines.map((l) => ledgerAbs(l.net));
  return { vats: ledgerSplit(vat, weights), net, vat };
}

function rateOf(treatment: DecidedTreatment, rates: VatRates): bigint {
  return treatment === "standard" || treatment === "reverse-charge"
    ? rates.standardBps : 0n;
}

/**
 * VAT of one document in signed fils. Tax is rounded once per document
 * and treatment group to the nearest fils (ER 61), then shared to the
 * lines by largest remainder, so the lines add to the document exactly.
 * Rounding acts on the magnitude: a negative document is the exact
 * negation of its positive twin. Reverse charge is taxed at the same
 * rate and self-assessed (DL 48(1), ER 48(4)); an import carries the
 * entered customs amount, which the engine does not compute.
 */
export function computeDocumentVat(
  lines: readonly VatLineInput[],
  rates: VatRates,
): VatDocumentResult {
  if (new Set(lines.map((l) => l.id)).size !== lines.length) {
    throw new EngineError("DUPLICATE_LINE_ID", "Line ids must be unique");
  }
  lines.forEach(checkLine);
  const out = new Map<string, VatLineResult>();
  const groups: VatGroupResult[] = [];
  for (const treatment of TAX_TREATMENTS) {
    if (treatment === "undetermined") continue;
    const members = lines.filter((l) => l.treatment === treatment);
    if (members.length === 0) continue;
    if (treatment === "import") {
      members.forEach((l) => out.set(l.id, { id: l.id, net: l.net,
        vat: l.enteredVat ?? LEDGER_ZERO, treatment }));
    } else {
      const g = rateGroup(members, rateOf(treatment, rates), rates);
      members.forEach((l, i) => out.set(l.id, { id: l.id, net: l.net,
        vat: g.vats[i] ?? LEDGER_ZERO, treatment }));
    }
    const vat = ledgerSum(members.map((l) => out.get(l.id)!.vat));
    groups.push({ treatment, vat, net: ledgerSum(members.map((l) => l.net)) });
  }
  return assemble(lines, out, groups, rates);
}

function sumOf(groups: readonly VatGroupResult[], t: DecidedTreatment):
  LedgerFils {
  return groups.find((g) => g.treatment === t)?.vat ?? LEDGER_ZERO;
}

function assemble(lines: readonly VatLineInput[],
  out: Map<string, VatLineResult>, groups: VatGroupResult[],
  rates: VatRates): VatDocumentResult {
  const netTotal = ledgerSum(lines.map((l) => l.net));
  const vatCharged = sumOf(groups, "standard");
  const codes: UnverifiedCode[] = [];
  if (groups.some((g) => g.treatment === "standard" ||
    g.treatment === "reverse-charge")) {
    codes.push(...rates.unverified.map((u) => u.code));
  }
  return {
    status: "proposed",
    lines: lines.map((l) => out.get(l.id)!),
    groups, netTotal, vatCharged,
    vatSelfAssessed: sumOf(groups, "reverse-charge"),
    vatImport: sumOf(groups, "import"),
    gross: ledgerAdd(netTotal, vatCharged), notesApplied: 0,
    unverified: flagsOf(codes),
  };
}
