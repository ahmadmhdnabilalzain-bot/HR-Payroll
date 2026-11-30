import { demoPlatform, demoSocial, demoWebsite } from "./demoData";
import { activeOf, connectedOf, DEMO_OWNER, type DataKind, type InsEvent,
  type Platform, type SocRow, type WebRow } from "./model";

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

/** The last connect or import event of a kind: the figure the data
 * is "as of" in the log. */
const lastSeq = (log: readonly InsEvent[], data: DataKind): number =>
  log.reduce((n, e) => e.data === data && e.kind !== "report"
    ? e.seq : n, 0);

/** The accounts whose Demo connection feeds the dashboards: none while a
 * CSV import is in force (the file's figures stand alone). */
export function liveConnections(log: readonly InsEvent[], data: DataKind)
  : string[] {
  const a = activeOf(log, data);
  return a !== null && a.origin === "csv" ? [] : connectedOf(log, data);
}

export const CONNECTION_LABEL = "Demo connection";

export function loadWebsite(log: readonly InsEvent[])
  : Loaded<WebRow> | null {
  const e = activeOf(log, "website");
  if (e !== null && e.data === "website") {
    return { origin: e.origin, owner: e.owner, label: e.label, seq: e.seq,
      rows: e.origin === "demo" ? upTo(demoWebsite(), e.through)
        : e.rows };
  }
  if (!liveConnections(log, "website").includes("website")) return null;
  return { origin: "demo", owner: DEMO_OWNER, label: CONNECTION_LABEL,
    seq: lastSeq(log, "website"), rows: demoWebsite() };
}

/** Social rows: the import in force plus the sample data of each
 * connected platform that the import holds no line for. */
export function loadSocial(log: readonly InsEvent[])
  : Loaded<SocRow> | null {
  const e = activeOf(log, "social");
  const base = e !== null && e.data === "social" ? e : null;
  const baseRows: SocRow[] = base === null ? []
    : base.origin === "demo" ? upTo(demoSocial(), base.through) : base.rows;
  const have = new Set<string>(baseRows.map((r) => r.platform));
  const extra: SocRow[] = [];
  for (const p of liveConnections(log, "social")) {
    if (!have.has(p)) {
      extra.push(...upTo(demoPlatform(p as Platform), base?.through));
    }
  }
  if (base === null && extra.length === 0) return null;
  const rows = [...baseRows, ...extra];
  return base === null
    ? { origin: "demo", owner: DEMO_OWNER, label: CONNECTION_LABEL,
      seq: lastSeq(log, "social"), rows }
    : { origin: base.origin, owner: base.owner, label: base.label,
      seq: lastSeq(log, "social"), rows };
}

/** Who may open Insights, and who may import and take reports. */
export const maySee = (s: { role: string }): boolean =>
  s.role === "hr" || s.role === "gm";
export const mayAct = (s: { role: string; readOnly: boolean }): boolean =>
  maySee(s) && !s.readOnly;

export const KINDS: readonly DataKind[] = ["website", "social"];
