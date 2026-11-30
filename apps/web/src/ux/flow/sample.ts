import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import { sayIn } from "./words";

/**
 * Sample data for empty screens (LEDGER 24n, U24): clearly labelled
 * fictional rows kept in the demo store only, never in a module's own
 * records, so the default story and every headline figure are
 * untouched. Loading and removing are both reversible and audited.
 */
export type SampleKind = "gigs" | "drafts" | "links";

export const SAMPLE_KINDS: readonly SampleKind[] = ["gigs", "drafts", "links"];

export interface FlowSlice { uxflow: { sample: SampleKind[] } }

export const FLOW_INITIAL: FlowSlice = { uxflow: { sample: [] } };

export type FlowAction =
  | { type: "flow-sample-load"; kind: SampleKind; by: string; on: string }
  | { type: "flow-sample-remove"; kind: SampleKind; by: string;
    on: string };

export const FLOW_ACTIONS = ["flow-sample-load",
  "flow-sample-remove"] as const;

type Host = FlowSlice & { readOnly: boolean };

export function reduceFlow<S extends Host>(s: S, a: FlowAction): S {
  if (s.readOnly) return s;
  const has = s.uxflow.sample.includes(a.kind);
  if (a.type === "flow-sample-load") {
    return has ? s : { ...s, uxflow: { sample:
      [...s.uxflow.sample, a.kind] } };
  }
  return !has ? s : { ...s, uxflow: { sample:
    s.uxflow.sample.filter((k) => k !== a.kind) } };
}

/** The row words of each kind: [title key, body key] pairs. */
export const SAMPLE_ROWS: Record<SampleKind, readonly (readonly
  [string, string])[]> = {
  gigs: [["sample.gig1", "sample.gig1b"], ["sample.gig2", "sample.gig2b"]],
  drafts: [["sample.dr1", "sample.dr1b"], ["sample.dr2", "sample.dr2b"]],
  links: [["sample.ln1", "sample.ln1b"], ["sample.ln2", "sample.ln2b"]],
};

export const SAMPLE_SCREEN: Record<SampleKind, string> = {
  gigs: "sample.gigs", drafts: "sample.drafts", links: "sample.links" };

/** The audit line: names the screen, never a person or an amount. */
export function flowAudit(a: FlowAction, c: AuditCtx):
  AuditAddition | null {
  const en = sayIn("en");
  const screen = en(SAMPLE_SCREEN[a.kind]);
  const load = a.type === "flow-sample-load";
  const had = c.s.uxflow.sample.includes(a.kind);
  if (c.s.readOnly || (load ? had : !had)) return null;
  return c.make(load ? "setup.sample-data-loaded"
    : "setup.sample-data-removed", "setup", { kind: "sample-data",
    id: a.kind, label: `Sample data: ${screen}` },
  en(load ? "sample.audit.load" : "sample.audit.remove",
    { who: c.who, screen }));
}
