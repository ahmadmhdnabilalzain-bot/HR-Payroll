import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { projectOf } from "./select";
import { standing, type ProjectsAction } from "./state";

/**
 * One audit line for each projects action: who did what to which
 * project and person, in hours (never an amount: the trail is read by
 * roles that may not see pay). Called with the state from before the
 * action, so a step the reducer would ignore writes nothing. Tasks are
 * made, marked done and taken back through the shared task list, which
 * has its own lines.
 */
export function projectsAudit(a: ProjectsAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s, d } = c;
  const name = (id: string): string => d.employee(id).name.en;
  const proj = (id: string): string => projectOf(s, id)?.name.en ?? id;
  const sub = (kind: string, id: string, label: string) =>
    ({ kind, id, label });
  switch (a.type) {
    case "prj-create": {
      const p = a.project;
      if (p.name.en.trim() === "" || p.ownerId === "") return null;
      return make("time.project-made", "time",
        sub("project", `pj-new-${s.prjSeq}`, p.name.en),
        `${who} made the project ${p.name.en}, owner ` +
        `${name(p.ownerId)}, ${p.start} to ${p.end}.`);
    }
    case "prj-phase": {
      const p = a.phase;
      if (projectOf(s, p.projectId) === undefined ||
        p.name.en.trim() === "" || p.start > p.end) return null;
      return make("time.project-phase-added", "time",
        sub("project", p.projectId, proj(p.projectId)),
        `${who} added the phase ${p.name.en} to ${proj(p.projectId)}, ` +
        `${p.start} to ${p.end}.`);
    }
    case "prj-assign": {
      const x = a.assignment;
      if (projectOf(s, x.projectId) === undefined || x.hoursPerWeek < 1 ||
        x.hoursPerWeek > 60 || x.from > x.to) return null;
      if (standing(s).some((y) => y.projectId === x.projectId &&
        y.personId === x.personId && y.from <= x.to && x.from <= y.to)) {
        return null;
      }
      return make("time.project-person-planned", "time",
        { ...sub("project", x.projectId, proj(x.projectId)),
          personId: x.personId },
        `${who} planned ${name(x.personId)} on ${proj(x.projectId)} for ` +
        `${x.hoursPerWeek} h a week, ${x.from} to ${x.to}.`);
    }
    case "prj-unassign": {
      const x = standing(s).find((y) => y.id === a.id);
      return x === undefined ? null : make("time.project-person-removed",
        "time", { ...sub("project", x.projectId, proj(x.projectId)),
          personId: x.personId },
        `${who} took ${name(x.personId)} off ${proj(x.projectId)} ` +
        `(${x.hoursPerWeek} h a week).`);
    }
    case "prj-status": {
      const p = projectOf(s, a.id);
      return p === undefined || p.status === a.status ? null
        : make("time.project-status-set", "time",
          sub("project", p.id, p.name.en),
          `${who} changed ${p.name.en} from ${p.status} to ${a.status}.`);
    }
  }
}
