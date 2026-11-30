import { demoSocial, demoWebsite } from "./demoData";
import { activeOf, type DataKind, type InsEvent, type SocRow,
  type WebRow } from "./model";

/**
 * The data in force for a dashboard: the latest import not cleared.
 * The demo source holds no rows in the log; they are made on reading
 * (same every time). A CSV import holds its own rows.
 */
export interface Loaded<R> {
  origin: "csv" | "demo";
  owner: string;
  label: string;
  seq: number;
  rows: R[];
}

const upTo = <R extends { date: string }>(rows: R[], through?: string)
  : R[] => through === undefined ? rows
  : rows.filter((r) => r.date <= through);

export function loadWebsite(log: readonly InsEvent[])
  : Loaded<WebRow> | null {
  const e = activeOf(log, "website");
  if (e === null || e.data !== "website") return null;
  return { origin: e.origin, owner: e.owner, label: e.label, seq: e.seq,
    rows: e.origin === "demo" ? upTo(demoWebsite(), e.through)
      : e.rows };
}

export function loadSocial(log: readonly InsEvent[])
  : Loaded<SocRow> | null {
  const e = activeOf(log, "social");
  if (e === null || e.data !== "social") return null;
  return { origin: e.origin, owner: e.owner, label: e.label, seq: e.seq,
    rows: e.origin === "demo" ? upTo(demoSocial(), e.through)
      : e.rows };
}

/** Who may open Insights, and who may import and take reports. */
export const maySee = (s: { role: string }): boolean =>
  s.role === "hr" || s.role === "gm";
export const mayAct = (s: { role: string; readOnly: boolean }): boolean =>
  maySee(s) && !s.readOnly;

export const KINDS: readonly DataKind[] = ["website", "social"];
