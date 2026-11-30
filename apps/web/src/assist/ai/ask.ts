import { createRegistry, runGuarded } from "@payroll/ai";
import type { Ctx } from "../answer-types";
import type { Outcome } from "../respond";
import type { AskAssistant } from "./contract";
import { createDemoModel } from "./demo-model";

/**
 * The one door from the Assistant screen to an answer: the guard
 * pipeline of @payroll/ai around the provider the setting names.
 */
export const askAssistant: AskAssistant = async (question, ctx: Ctx,
  opts) => {
  let outcome: Outcome | null = null;
  const providers = createRegistry([createDemoModel(ctx, (o) => {
    outcome = o;
  })]);
  const deps = { providers, settings: opts.settings, on: opts.on };
  const response = await runGuarded(opts.audit === undefined ? deps
    : { ...deps, audit: opts.audit }, { requestId: opts.requestId,
    seat: ctx.role, lang: ctx.lang, question,
    hideAmounts: opts.hideAmounts });
  return { response, outcome };
};
