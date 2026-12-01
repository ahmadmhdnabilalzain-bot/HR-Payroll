import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { CompetencyAction } from "./state";

/** The audit line for a change to the framework or an assessment. Each
 * line names who did it; an assessment names the person it concerns. */
export function competencyAudit(a: CompetencyAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.type === "comp-save") {
    const name = a.competency.name.en;
    return c.make(a.competency.id === null ? "competency.add"
      : "competency.edit", "people",
    { kind: "competency", id: a.competency.id ?? "new", label: name },
    `${c.who} ${a.competency.id === null ? "added" : "changed"} the ` +
      `competency ${name}.`);
  }
  if (a.type === "comp-remove") {
    const name = c.s.perfCompetencies.find((x) => x.id === a.id)?.name.en
      ?? a.id;
    return c.make("competency.remove", "people",
      { kind: "competency", id: a.id, label: name },
      `${c.who} removed the competency ${name}.`);
  }
  const name = c.s.perfCompetencies.find((x) => x.id === a.competencyId)
    ?.name.en ?? a.competencyId;
  return c.make("competency.assess", "people",
    { kind: "competency", id: a.competencyId, label: name,
      personId: a.employeeId },
    `${c.who} recorded a ${a.kind} assessment of level ${a.level} for ` +
      `${name}.`);
}
