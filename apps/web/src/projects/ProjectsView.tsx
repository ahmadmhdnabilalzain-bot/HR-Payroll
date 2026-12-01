import { useDemo } from "../demo/state";
import { Outside } from "../shell/Outside";
import type { ViewProps } from "../views";
import { ListPage } from "./List";
import { Resources } from "./Resources";
import { seesProjects } from "./select";
import { StatusPage } from "./StatusPage";

/**
 * `#/projects`, `#/projects/resources`, `#/projects/<id>`. HR, the
 * General manager and managers only: the IT manager and everyone else
 * are outside (the route guard says it first).
 */
export function ProjectsView(p: ViewProps) {
  const { state } = useDemo();
  if (!seesProjects(state.role)) return <Outside />;
  const [a] = p.rest;
  if (a === undefined) return <ListPage />;
  if (a === "resources") return <Resources />;
  return <StatusPage id={a} />;
}
