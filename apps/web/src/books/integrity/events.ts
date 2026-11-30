import type { IntegrityCode, IntegrityFrequency }
  from "@payroll/engine";

/**
 * FIN-008: a run of the integrity check and the schedule setting. A run
 * records the month, counts and an ok flag, never an amount or a name.
 * Who and when are added by books/types.ts.
 */
export type IntegrityEvent =
  | { kind: "integrity-run";
      /** The month the books were at, "YYYY-MM". */
      period: string;
      checked: number;
      findings: number;
      /** Findings per check code (zero when it passed). */
      counts: Readonly<Record<IntegrityCode, number>>;
      ok: boolean }
  | { kind: "integrity-schedule"; frequency: IntegrityFrequency };
