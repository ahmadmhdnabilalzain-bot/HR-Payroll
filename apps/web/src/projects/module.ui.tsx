import { defineUi } from "../kernel/ui";
import { ProjectsView } from "./ProjectsView";

export default defineUi({
  id: "projects",
  views: () => ({ projects: ProjectsView }),
});
