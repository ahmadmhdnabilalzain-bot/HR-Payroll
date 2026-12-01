import type { RecurTemplate } from "@payroll/engine";

/**
 * Recurring journals (FIN-024). A template is saved, paused, resumed or
 * ended, and every run is one entry that names the template, the period
 * and the idempotency key `${templateId}:${period}`. The journal itself
 * is the ledger's own manual journal (j-prepare): it waits for a second
 * person there, so this log never posts anything.
 */
export type RecurringEvent =
  | { kind: "recurring-save"; template: RecurTemplate }
  | { kind: "recurring-pause"; templateId: string }
  | { kind: "recurring-resume"; templateId: string }
  | { kind: "recurring-end"; templateId: string }
  | { kind: "recurring-run"; templateId: string; period: string;
    key: string; /** The ledger's number for the journal the run made. */
    ledgerSeq: number }
  | { kind: "recurring-reverse"; templateId: string; period: string;
    key: string };
