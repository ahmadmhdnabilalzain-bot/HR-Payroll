import {
  fils,
  VAT201_BOXES,
  type BoxColumn,
  type BoxFigure,
  type Emirate,
  type Fils,
} from "@payroll/engine";
import type { PortalBox } from "./model";
import { usedEmirates, type VatView } from "./vat";

/**
 * The rows of the VAT return as the page, the PDF and the explain
 * drawer show them: the engine's figures box by box in the layout of
 * the rule pack, each with where it comes from. Boxes 2, 6 and 7 are
 * entered from the authority's portal and never worked out here.
 */
export type LineStatus = "computed" | "entered" | "none" | "not-entered" |
  "blocked" | "total";

export interface VatLine {
  id: string;
  box: string;
  emirate: Emirate | null;
  section: "outputs" | "inputs" | "totals";
  /** The columns the layout gives this box. */
  cols: readonly BoxColumn[];
  amount: Fils | null;
  vat: Fils | null;
  adj: Fils | null;
  /** Box 15 only: a refund is asked for (null: not applicable). */
  flag: boolean | null;
  status: LineStatus;
  portal: boolean;
}

const TOTALS = ["8", "11", "12", "13", "14", "15"];

const one = (x: Fils | null): BoxFigure =>
  ({ amount: null, vat: x, adjustment: null });

function figureOf(v: VatView, box: string, e: Emirate | null)
  : BoxFigure {
  const r = v.result;
  if (box === "1") return r.box1[e ?? "AZ"];
  if (box === "12") return one(r.box12);
  if (box === "13") return one(r.box13);
  if (box === "14") return one(r.box14);
  if (box === "15") return one(null);
  return r.boxes[box as keyof typeof r.boxes];
}

function statusOf(v: VatView, box: string): LineStatus {
  if (box === "2" || box === "6" || box === "7") {
    return v.portal[box as PortalBox].kind;
  }
  if (TOTALS.includes(box)) {
    return v.result.status === "complete" ? "total" : "blocked";
  }
  return "computed";
}

/** Every row of the return, Box 1 once per emirate with a figure. */
export function vatLines(v: VatView): VatLine[] {
  const used = usedEmirates(v);
  return VAT201_BOXES.flatMap((d): VatLine[] => {
    const es: (Emirate | null)[] = d.box !== "1" ? [null]
      : used.length === 0 ? ["AZ"] : used;
    return es.map((e) => {
      const f = figureOf(v, d.box, e);
      return { id: e === null ? d.box : `${d.box}:${e}`, box: d.box,
        emirate: e, section: d.section, cols: d.columns,
        amount: d.columns.includes("amount") ? f.amount : null,
        vat: d.columns.includes("vat") ? f.vat : null,
        adj: d.columns.includes("adjustment") ? f.adjustment : null,
        flag: d.box === "15" ? v.result.box15 : null,
        status: statusOf(v, d.box), portal: d.ftaPopulated };
    });
  });
}

/** The figure a row is read by: its VAT, else its amount. */
export const headOf = (l: VatLine): Fils | null => l.vat ?? l.amount;

export const zero = fils(0n);
