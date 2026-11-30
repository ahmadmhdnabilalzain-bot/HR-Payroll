import { demoSocial, demoWebsite } from "./demoData";
import type { DataKind, SocRow, WebRow } from "./model";
import type { WordKey } from "./words";

/**
 * The source registry: the insights counterpart of the connector
 * registry idea. A source is a mapper that calls nobody: `deliver` turns
 * what the source holds into rows in the file layouts, up to a day. The
 * two entries here are the labelled Demo source (fictional figures made
 * by demoData.ts, the same every time). A real export from a company's
 * own platform account could be added later as another SourceDef, and
 * would still arrive as rows the import rules check.
 *
 * There are NO network calls, keys or live platform access anywhere in
 * this file or in a schedule, and no partnership with any platform is
 * claimed. Pure: no clock, no screen.
 */
export interface SourceDef {
  id: string;
  /** The label shown beside the source (a word key). */
  label: WordKey;
  data: DataKind;
  /** True for a source whose figures are fictional. */
  demo: true;
  /** The rows delivered up to and including the day `through` (ISO). */
  deliver(through: string): WebRow[] | SocRow[];
}

const upTo = <R extends { date: string }>(rows: R[], through: string)
  : R[] => rows.filter((r) => r.date <= through);

export const SOURCES: readonly SourceDef[] = [
  { id: "demo-website", label: "r.src.demo", data: "website", demo: true,
    deliver: (through) => upTo(demoWebsite(), through) },
  { id: "demo-social", label: "r.src.demo", data: "social", demo: true,
    deliver: (through) => upTo(demoSocial(), through) },
];

/** The source that feeds a kind of data. */
export function sourceFor(data: DataKind): SourceDef {
  return SOURCES.find((x) => x.data === data) as SourceDef;
}
