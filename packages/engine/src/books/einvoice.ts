/**
 * The totals tie-out of a structured invoice file (FIN-007), pure,
 * bigint fils. It only adds: the lines' net, the lines' VAT, what the
 * lines come to together, and sets each against what the file states.
 * It decides nothing and names no rule.
 */
export interface EinvoiceTieInput {
  lines: readonly { net: bigint; vat: bigint | null }[];
  stated: { net: bigint; vat: bigint; gross: bigint };
}

export interface EinvoiceTieOut {
  linesNet: bigint;
  linesVat: bigint;
  /** Lines' net plus lines' VAT. */
  linesTotal: bigint;
  /** The file's own net plus its own VAT. */
  statedTotal: bigint;
  stated: EinvoiceTieInput["stated"];
  netTies: boolean;
  vatTies: boolean;
  /** The file's total equals its own net plus VAT. */
  grossTies: boolean;
  /** The file's total equals the lines plus their VAT. */
  linesTie: boolean;
  /** Every comparison holds. */
  ties: boolean;
}

export function einvoiceTieOut(i: EinvoiceTieInput): EinvoiceTieOut {
  const linesNet = i.lines.reduce((a, l) => a + l.net, 0n);
  const linesVat = i.lines.reduce((a, l) => a + (l.vat ?? 0n), 0n);
  const linesTotal = linesNet + linesVat;
  const statedTotal = i.stated.net + i.stated.vat;
  const netTies = linesNet === i.stated.net;
  const vatTies = linesVat === i.stated.vat;
  const grossTies = statedTotal === i.stated.gross;
  const linesTie = linesTotal === i.stated.gross;
  return { linesNet, linesVat, linesTotal, statedTotal,
    stated: i.stated, netTies, vatTies, grossTies, linesTie,
    ties: netTies && vatTies && grossTies && linesTie };
}
