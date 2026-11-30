import { DELEGATE_OF, type SignRole } from "@payroll/demo-data";
import { text, type Explanation } from "../../components/explain";
import { roleWord } from "./model";
import type { Say } from "./words";

/**
 * The working behind "who may stand in for this step": the role, the
 * stand-in role the table names, the seat holder today, and the rules
 * used. The rule is the company's own signing table, so its status is
 * "convention" with the table as the citation, never a law.
 */
export function standInExplain(p: { stepId: string; title: string;
  role: SignRole; holder: string | null; say: Say }): Explanation {
  const { say, role } = p;
  const standIn = DELEGATE_OF[role];
  const vars = { role: roleWord(role), standIn: roleWord(standIn) };
  const who = p.holder ?? say("del.tableNone");
  return { id: `ux-people:${p.stepId}:${role}`, title: say("x.title"),
    subject: say("x.subject", { title: p.title, role: vars.role }),
    summary: say("x.summary"),
    result: { label: say("x.result"), value: text(who) },
    inputs: [
      { label: say("x.role"), value: text(vars.role),
        from: say("x.table") },
      { label: say("x.holder"), value: text(who), from: say("x.table") }],
    rules: [say("x.rule1"), say("x.rule2"), say("x.rule3"),
      say("x.rule4")].map((t) => ({ text: t, status: "convention" as const,
      statusLabel: say("x.status"), citation: say("x.cite") })),
    steps: [{ text: say("x.step1", vars), value: text(vars.standIn) },
      { text: say("x.step2"), value: text(who) }],
    notComputed: p.holder === null ? [say("del.tableNone")] : [],
    scope: say("x.scope") };
}
