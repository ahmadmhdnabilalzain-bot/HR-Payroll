import { ASSIGNMENTS, PROJECTS } from "./seed";
import type { Assignment, Phase, Project, ProjectStatus } from "./types";

/**
 * The projects slice of the demo store. The projects, phases and
 * people of the seed are fixed demo data (seed.ts); the store holds only
 * what people do: projects made, phases added, people put on a project
 * (or taken off), and a project's status. Tasks are not here: they are
 * the shared task list (`task-assign` with `linkedTo` a project).
 */
export interface ProjectsSlice {
  /** Projects made in the demo, newest first. */
  prjMade: Project[];
  /** Phases added in the demo, oldest first. */
  prjPhases: Phase[];
  /** People put on a project in the demo, oldest first. */
  prjStaff: Assignment[];
  /** Ids of assignments taken off (seeded or made). */
  prjGone: string[];
  /** A project's status set in the demo (any project). */
  prjStatus: Record<string, ProjectStatus>;
  prjSeq: number;
}

export type ProjectsAction =
  | { type: "prj-create"; project: Omit<Project, "id"> }
  | { type: "prj-phase"; phase: Omit<Phase, "id"> }
  | { type: "prj-assign"; assignment: Omit<Assignment, "id"> }
  | { type: "prj-unassign"; id: string }
  | { type: "prj-status"; id: string; status: ProjectStatus };

export const PROJECTS_TYPES = { "prj-create": true, "prj-phase": true,
  "prj-assign": true, "prj-unassign": true, "prj-status": true } as const;

export const PROJECTS_INITIAL: ProjectsSlice = { prjMade: [],
  prjPhases: [], prjStaff: [], prjGone: [], prjStatus: {}, prjSeq: 1 };

/** The most whole hours a person can be planned for in a week. */
export const MAX_HOURS = 60;

export const projectIdOf = (seq: number): string => `pj-new-${seq}`;
export const phaseIdOf = (seq: number): string => `ph-new-${seq}`;
export const assignIdOf = (seq: number): string => `pa-new-${seq}`;

const exists = (s: Pick<ProjectsSlice, "prjMade">, id: string): boolean =>
  PROJECTS.some((p) => p.id === id) || s.prjMade.some((p) => p.id === id);

/** Every assignment still standing: the seed's and the demo's. */
export const standing = (s: Pick<ProjectsSlice, "prjStaff" | "prjGone">):
  Assignment[] => [...ASSIGNMENTS, ...s.prjStaff].filter((a) =>
  !s.prjGone.includes(a.id));

export const validDates = (from: string, to: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to) &&
  from <= to;

export const validHours = (n: number): boolean =>
  Number.isInteger(n) && n >= 1 && n <= MAX_HOURS;

/** Another standing assignment of the same person on the same project
 * that shares a day with the span (a person is on a project once at a
 * time). */
export function clashes(list: readonly Assignment[], a: Pick<Assignment,
  "projectId" | "personId" | "from" | "to">): boolean {
  return list.some((x) => x.projectId === a.projectId &&
    x.personId === a.personId && x.from <= a.to && a.from <= x.to);
}

export function reduceProjects<S extends ProjectsSlice>(s: S,
  a: ProjectsAction): S {
  switch (a.type) {
    case "prj-create": {
      const p = a.project;
      if (p.name.en.trim() === "" || p.ownerId === "" ||
        !validDates(p.start, p.end)) return s;
      return { ...s, prjSeq: s.prjSeq + 1, prjMade: [{ ...p,
        id: projectIdOf(s.prjSeq) }, ...s.prjMade] };
    }
    case "prj-phase": {
      const p = a.phase;
      if (!exists(s, p.projectId) || p.name.en.trim() === "" ||
        !validDates(p.start, p.end)) return s;
      return { ...s, prjSeq: s.prjSeq + 1, prjPhases: [...s.prjPhases,
        { ...p, id: phaseIdOf(s.prjSeq) }] };
    }
    case "prj-assign": {
      const x = a.assignment;
      if (!exists(s, x.projectId) || !validHours(x.hoursPerWeek) ||
        !validDates(x.from, x.to) || x.personId === "" ||
        clashes(standing(s), x)) return s;
      return { ...s, prjSeq: s.prjSeq + 1, prjStaff: [...s.prjStaff,
        { ...x, id: assignIdOf(s.prjSeq) }] };
    }
    case "prj-unassign": {
      const known = [...ASSIGNMENTS, ...s.prjStaff].some((x) =>
        x.id === a.id);
      if (!known || s.prjGone.includes(a.id)) return s;
      return { ...s, prjGone: [...s.prjGone, a.id] };
    }
    case "prj-status": {
      if (!exists(s, a.id)) return s;
      const was = s.prjStatus[a.id] ?? PROJECTS.find((p) => p.id === a.id)
        ?.status ?? s.prjMade.find((p) => p.id === a.id)?.status;
      if (was === a.status) return s;
      return { ...s, prjStatus: { ...s.prjStatus, [a.id]: a.status } };
    }
  }
}
