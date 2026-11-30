import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { Bands } from "./Bands";
import { Gaps } from "./Gaps";
import { Import } from "./Import";
import { People } from "./People";
import { useBenchmarks } from "./useBenchmarks";

/**
 * `#/benchmarks` (bands), `/people`, `/gaps` and `/import`. HR and the
 * General manager only: any other role (the IT manager, a line
 * manager, an employee) gets the shell's "not yours to open" page, and
 * no figure is ever put in the page for them.
 */
export function BenchmarksView(p: ViewProps) {
  const { sees, imports } = useBenchmarks();
  if (!sees) return <Outside />;
  switch (p.rest[0]) {
    case undefined: return <Bands />;
    case "people": return <People />;
    case "gaps": return <Gaps />;
    case "import": return imports ? <Import /> : <Outside />;
    default: return <Outside missing />;
  }
}
