import type { AiLine, AiProvider, AiRequest, ProviderAnswer,
  ProviderInfo } from "@payroll/ai";
import type { Ctx, Line } from "../answer-types";
import { respond, type Outcome } from "../respond";

/**
 * The 'Demo model' (LEDGER 24dp): the only provider today. It is the
 * documented rule table (respond.ts) behind the provider interface. It
 * reads no model, makes no network call and keeps no clock: the rules
 * are the only brain, so what it says can be checked against the table.
 */
export const DEMO_MODEL_INFO: ProviderInfo = {
  id: "demo-model",
  label: { en: "Demo model", ar: "النموذج التجريبي" },
  kind: "demo",
  calls: "none",
};

const line = (l: Line): AiLine => l.kind === "text" ? l
  : { kind: "money", label: l.label, fils: BigInt(l.value) };

const ids = (rules: readonly { id: string }[]): string[] =>
  rules.map((r) => r.id);

/** One rule-table outcome as a provider answer. */
export function toProviderAnswer(o: Outcome): ProviderAnswer {
  if (o.kind === "answer") {
    return { path: { kind: "rules", ruleId: o.rule.id, score: o.score,
      scope: o.rule.scope },
    lines: o.answer.lines.map(line), records: o.answer.records,
    steps: o.answer.steps, nearest: [] };
  }
  if (o.kind === "denied") {
    return { path: { kind: "denied", ruleId: o.rule.id,
      why: o.pay ? "pay-it" : "seat" },
    lines: [], records: [], steps: [], nearest: ids(o.nearest) };
  }
  return { path: { kind: "none" }, lines: [], records: [], steps: [],
    nearest: ids(o.nearest) };
}

export function createDemoModel(ctx: Ctx,
  onOutcome?: (o: Outcome) => void): AiProvider {
  return {
    info: DEMO_MODEL_INFO,
    answer(req: AiRequest): Promise<ProviderAnswer> {
      // Never answer for a seat other than the one the context holds.
      if (req.seat !== ctx.role) {
        return Promise.resolve({ path: { kind: "denied", ruleId: "none",
          why: "seat" }, lines: [], records: [], steps: [], nearest: [] });
      }
      const o = respond(req.prompt, { ...ctx, lang: req.lang });
      if (onOutcome !== undefined) onOutcome(o);
      return Promise.resolve(toProviderAnswer(o));
    },
  };
}
