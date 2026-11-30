import type { Action } from "../demo/state";
import { batchRows, type PlanRow } from "./bulk";
import type { MergeTemplate } from "./state";

/**
 * Make the letters of a plan: one request per person who can have one
 * (each audited by the request store as a letter sent), then one batch
 * record (audited once, with the counts). `nextAsk` is the request
 * store's counter when the plan was made; the request ids follow from
 * it, so the batch can point at each letter.
 */
export function runBatch(dispatch: (a: Action) => void,
  plan: readonly PlanRow[], nextAsk: number, tpl: MergeTemplate,
  by: string, on: string): { made: number; failed: number } {
  const rows = batchRows(plan, nextAsk);
  for (const r of plan) {
    if (r.draft !== null) dispatch({ type: "ask-new", draft: r.draft });
  }
  dispatch({ type: "mm-batch", batch: { templateId: tpl.id,
    templateName: tpl.name, lang: tpl.lang, by, on, rows } });
  const made = rows.filter((r) => r.askId !== null).length;
  return { made, failed: rows.length - made };
}
