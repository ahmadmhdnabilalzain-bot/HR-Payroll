import {
  MONEY_MAX_FILS,
  type BoxView,
  type FtaBoxPut,
  type VatReturnInputs,
} from "@payroll/contract";
import {
  EMIRATES,
  fils,
  parseAed,
  VAT201_BOXES,
  type AdjustmentKey,
  type BoxFigure,
  type Fils,
  type FtaBoxInput,
  type MiddleBox,
  type Vat201,
  type Vat201Doc,
  type Vat201Input,
  type VatPeriod,
} from "@payroll/engine";
import { toSignedMoney } from "../db/money";
import { ApiError } from "../http/errors";
import type { DocRow } from "./ledger-read";

/** Pure mapping between stored rows, wire inputs and the engine. */
export function parseSigned(s: string): Fils {
  return s.startsWith("-") ? fils(-parseAed(s.slice(1))) : parseAed(s);
}

function ftaBox(b: FtaBoxPut): FtaBoxInput {
  return b.kind === "entered" ? { kind: "entered",
    amount: parseSigned(b.amount), vat: parseSigned(b.vat) } : b;
}

function docOf(r: DocRow): Vat201Doc {
  return { id: r.id, direction: r.direction, kind: r.kind,
    treatment: r.treatment, emirate: r.emirate, net: fils(BigInt(r.net)),
    vat: fils(BigInt(r.vat)), claimedVat: r.claimed_vat === null ? null
      : fils(BigInt(r.claimed_vat)),
    correctsPeriodStart: r.corrects_period_start };
}

/** Active documents only; amounts as fils, signed inputs parsed. */
export function toVat201Input(docs: readonly DocRow[],
  inputs: VatReturnInputs, period: VatPeriod): Vat201Input {
  const adjustments: Partial<Record<AdjustmentKey, Fils>> = {};
  for (const [k, v] of Object.entries(inputs.adjustments)) {
    if (v !== undefined) adjustments[k as AdjustmentKey] = parseSigned(v);
  }
  return { periodStart: period.start, periodEnd: period.end,
    documents: docs.filter((d) => d.status === "active").map(docOf),
    box2: ftaBox(inputs.box2), box6: ftaBox(inputs.box6),
    box7: ftaBox(inputs.box7), adjustments,
    refundRequested: inputs.refundRequested };
}

/** A signed wire amount; above the wire cap is a clean 422. */
export function signed(f: Fils | null): string | null {
  if (f === null) return null;
  if ((f < 0n ? -f : f) > MONEY_MAX_FILS) {
    throw new ApiError("RETURN_AMOUNT_TOO_LARGE");
  }
  return toSignedMoney(f);
}

function row(box: string, emirate: BoxView["emirate"], label: string,
  f: BoxFigure): BoxView {
  return { box, emirate, guideLabel: label, amount: signed(f.amount),
    vat: signed(f.vat), adjustment: signed(f.adjustment) };
}

export interface ReturnFigures {
  boxes: BoxView[];
  box12: string | null;
  box13: string | null;
  box14: string | null;
  box15: boolean | null;
}

/** Boxes 1 to 11 in guide order (Box 1 as seven emirate rows). */
export function toReturnView(v: Vat201): ReturnFigures {
  const boxes: BoxView[] = [];
  for (const def of VAT201_BOXES) {
    if (def.box === "1") {
      for (const e of EMIRATES) {
        boxes.push(row("1", e, def.guideLabel, v.box1[e]));
      }
    } else if (Number(def.box) <= 11) {
      boxes.push(row(def.box, null, def.guideLabel,
        v.boxes[def.box as MiddleBox]));
    }
  }
  return { boxes, box12: signed(v.box12), box13: signed(v.box13),
    box14: signed(v.box14), box15: v.box15 };
}

/** The guide label of a total box (12 to 15). */
export function totalLabel(box: "12" | "13" | "14" | "15"): string {
  return VAT201_BOXES.find((b) => b.box === box)!.guideLabel;
}

/** The box a document lands in, as the engine places it. */
export function boxOf(r: DocRow): string | null {
  if (r.direction === "sale") {
    return { standard: "1", "zero-rated": "4", exempt: "5",
      "out-of-scope": null, "reverse-charge": null }[r.treatment];
  }
  return { standard: "9", "reverse-charge": "3,10", "zero-rated": null,
    exempt: null, "out-of-scope": null }[r.treatment];
}

/** Every field the computation reads, so any edit changes the hash. */
export function hashView(docs: readonly DocRow[], inputs: VatReturnInputs) {
  return { inputs, docs: docs.map((d) => ({ id: d.id,
    direction: d.direction, kind: d.kind, treatment: d.treatment,
    emirate: d.emirate, net: String(d.net), vat: String(d.vat),
    claimedVat: d.claimed_vat === null ? null : String(d.claimed_vat),
    taxDate: d.tax_date, corrects: d.corrects_period_start,
    status: d.status, updatedAt: d.updated_at })) };
}
