import {
  fils,
  packParamsView,
  type RulePack,
  type RuleStatus,
  type TraceRule,
} from "@payroll/engine";
import type { ExplainRule, SourceStatus } from "../components/explain/types";
import { formatMoney } from "../i18n/format";
import type { Say } from "./words";

/**
 * A trace line's rules as the explain drawer shows them: what the rule
 * is, its value, its status and its source, all read from the engine's
 * trace and the rule pack (packParamsView). A hypothetical rule is
 * shown as unsourced; an amount is written as money, so Hide amounts
 * masks it in the drawer and in the PDF.
 */
const STATUS: Record<RuleStatus, SourceStatus> = {
  official: "official", secondary: "secondary", convention: "convention",
  hypothetical: "unsourced", unsourced: "unsourced",
};

export function valueText(key: string, value: string, lang: "en" | "ar")
  : string {
  if (value === "null" || value === "") return "";
  if (/Fils$/.test(key) && /^-?\d+$/.test(value)) {
    return formatMoney(fils(BigInt(value)), lang);
  }
  if (/Bps$/.test(key) && /^\d+$/.test(value)) {
    return `${String(Number(value) / 100)}%`;
  }
  return value;
}

export interface RuleRow extends ExplainRule {
  key: string;
  raw: RuleStatus;
}

export function rulesOf(rules: readonly TraceRule[],
  packs: readonly RulePack[], onDate: string, say: Say,
  lang: "en" | "ar"): RuleRow[] {
  const view = new Map(packParamsView(packs, onDate).map((v) =>
    [v.key, v]));
  const seen = new Set<string>();
  return rules.filter((r) => {
    if (seen.has(r.key)) return false;
    seen.add(r.key);
    return true;
  }).map((r) => {
    const v = view.get(r.key);
    const value = valueText(r.key, r.value, lang);
    const what = say(`rule.${r.key}`);
    const note = v?.sourceNote ?? null;
    return { key: r.key, raw: r.status,
      text: value === "" ? say("rule.unset", { what })
        : say("rule.line", { what, value }),
      status: STATUS[r.status],
      statusLabel: r.status === "hypothetical" ? say("rule.hyp") : null,
      citation: note === null ? null : v?.sourceUrl == null ? note
        : `${note} (${v.sourceUrl})`,
    };
  });
}
