import { explainCount } from "./explain";
import type { Read } from "./gaps";
import type { DocRule, RuleSummary, Scope } from "./rules";
import { kindWord, type Say } from "./words";

export const scopeWord = (say: Say, sc: Scope): string =>
  sc.by === "all" ? say("scopeAll") : sc.by === "grade"
    ? say("scopeGrade", { grade: sc.grade })
    : say("scopeRole", { role: sc.role });

export const ruleText = (say: Say, r: DocRule, day: string): string =>
  say("eRuleText", { kind: kindWord(say, r.kind),
    who: scopeWord(say, r.scope), day });

type Which = "inScope" | "holding" | "waived" | "missing";

/** The explanation of one count of one rule's summary line. */
export function summaryExplain(say: Say, r: Read, x: RuleSummary,
  which: Which, day: string) {
  const all = r.people.length;
  const parts = {
    inScope: [{ text: say("eAll"), n: all, op: "add" as const },
      { text: say("eNotScope"), n: all - x.inScope, op: "less" as const }],
    holding: [{ text: say("ePeople"), n: x.inScope, op: "add" as const },
      { text: say("eMissing"), n: x.missing, op: "less" as const },
      { text: say("eWaived"), n: x.waived, op: "less" as const }],
    waived: [{ text: say("ePeople"), n: x.inScope, op: "add" as const },
      { text: say("eHold"), n: x.holding, op: "less" as const },
      { text: say("eMissing"), n: x.missing, op: "less" as const }],
    missing: [{ text: say("ePeople"), n: x.inScope, op: "add" as const },
      { text: say("eHold"), n: x.holding, op: "less" as const },
      { text: say("eWaived"), n: x.waived, op: "less" as const }],
  }[which];
  const title = say(({ inScope: "inScope", holding: "holding",
    waived: "waivedWord", missing: "missingWord" } as const)[which]);
  return explainCount(say, `${x.rule.id}:${which}`,
    `${title}: ${kindWord(say, x.rule.kind)}`, say("explainSubject"),
    x[which], parts, [ruleText(say, x.rule, day)], say("eFromRules"));
}
