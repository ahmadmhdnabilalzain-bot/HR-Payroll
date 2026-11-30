import type { EffectDef } from "../kernel/define";

/**
 * One adapter between two optional modules (task 27, contract rule 3).
 * A file `wiring/<a>-<b>.adapter.ts` exports `adapter`; the wiring
 * module finds every such file with one glob, so deleting a file (the
 * removal kit does it with the module it names) never breaks the rest.
 * Nothing here is imported by ledger, payables, reports or the shell.
 */
export interface Adapter {
  /** "crm-sales": the two modules it joins. */
  id: string;
  /** Sets the ports (both sides) to the real thing. Idempotent. */
  install(): void;
  /** Sets the ports back to their fallbacks (tests, "other module off"). */
  uninstall(): void;
  /** Steps after a reducer that change the other module's slice. */
  effects: readonly EffectDef[];
}
