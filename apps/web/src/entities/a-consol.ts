import type { DemoData } from "../demo/data/types";
import {
  consolidate,
  type ConsolRow,
  type Consolidated,
  type MainFigures,
} from "./consolidate";
import { GROUP_MONTH } from "./data";
import { NoRate } from "./money";
import type { EntitiesState } from "./types";

/** The bank's figures come from the demo's own pay run and roster;
 * nothing is recomputed here (the headline figures never move). */
export function mainFigures(d: DemoData): MainFigures {
  return { headcount: d.people.people().length,
    grossFils: BigInt(d.headline().grossTotalFils) };
}

export type GroupRows =
  | { ok: true; c: Consolidated }
  | { ok: false; ccy: string; date: string };

/** The consolidated month, or the missing rate that stops it (never a
 * guess: the page says which rate to add). */
export function groupRows(e: EntitiesState, main: MainFigures,
  month: string = GROUP_MONTH): GroupRows {
  try {
    return { ok: true, c: consolidate(e, month, main) };
  } catch (x) {
    if (x instanceof NoRate) return { ok: false, ccy: x.ccy, date: x.date };
    throw x;
  }
}

export const rowOf = (c: Consolidated, id: string): ConsolRow | undefined =>
  c.rows.find((r) => r.entityId === id);

/** What an Explain button opens: a figure of a row, or of the totals. */
export interface Which {
  kind: "head" | "own" | "aed";
  /** An entity id, or "all" for the totals row. */
  id: string;
}
