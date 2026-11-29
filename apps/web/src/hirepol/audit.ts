import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { HirePolAction } from "./state";

/**
 * The audit line for each change to the client's hiring settings and
 * each Finance check. A line names the setting or the request; it
 * never holds an amount, a package or a person's pay.
 */
export function hirePolAudit(a: HirePolAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s } = c;
  const to = (kind: string, id: string, label: string) =>
    ({ kind, id, label });
  switch (a.type) {
    case "hp-chain":
      return make("people.hiring-chain-set", "people",
        to("setting", "hiring-chain", "Who signs off a hiring request"),
        `${who} changed who signs off a hiring request.`);
    case "hp-nationality":
      return make("people.hiring-post-setting", "people",
        to("setting", "hiring-post", "Nationality on the post draft"),
        `${who} ${a.show ? "turned on" : "turned off"} the nationality ` +
        "line on a post draft.");
    case "hp-tpl-save":
      return make("people.hiring-template-edited", "people",
        to("template", a.id, "Job description template"),
        `${who} edited a job description template.`);
    case "hp-tpl-reset":
      return make("people.hiring-template-reset", "people",
        to("template", a.id, "Job description template"),
        `${who} put a job description template back to its start.`);
    case "hp-tpl-add":
      return make("people.hiring-template-added", "people",
        to("template", `custom:${s.hirePol.seq}`,
          "Job description template"),
        `${who} added a job description template: ${a.title}.`);
    case "hp-tpl-remove":
      return make("people.hiring-template-removed", "people",
        to("template", a.id, "Job description template"),
        `${who} removed a job description template.`);
    case "hp-check":
      return make("people.hiring-checked", "people",
        to("hiring-request", a.requestId, "Hiring request"),
        `${who} checked the cost of a hiring request.`);
    case "hp-check-undo":
      return make("people.hiring-check-undone", "people",
        to("hiring-request", a.requestId, "Hiring request"),
        `${who} took back their check of a hiring request.`);
  }
}
