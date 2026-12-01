import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { projectsAudit } from "./audit";
import {
  PROJECTS_INITIAL,
  PROJECTS_TYPES,
  type ProjectsAction,
  type ProjectsSlice,
  reduceProjects,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends ProjectsSlice {}
  interface ActionMap { projects: ProjectsAction }
  interface SectionMap { projects: true }
}

/**
 * Project management: projects for a client or for an internal owner,
 * their phases, tasks (the shared task list, linked to the project),
 * the people planned on them for hours a week, a plain week grid of who
 * is over or under capacity (shift hours less leave signed off), and a
 * status page of progress, hours used against the plan and overdue
 * tasks. Actual hours come from the billing module's entries, through
 * the billing project each project is linked to. It owns the section
 * `#/projects`. OFF by default (`sectors: []`: no sector turns it on);
 * `?on=projects` switches it on for a visit. It records and shows
 * hours; it posts and pays nothing.
 */
export default defineModule({
  id: "projects",
  title: "Project management",
  sectors: [],
  sections: ["projects"],
  slices: () => [
    slice<ProjectsAction>({ id: "projects", initial: PROJECTS_INITIAL,
      types: PROJECTS_TYPES, reduce: reduceProjects }),
  ],
  areas: () => [{ group: "projects", areas: AREAS }],
  audit: () => [audit<ProjectsAction>(PROJECTS_TYPES, (a, c) =>
    projectsAudit(a, c))],
});
