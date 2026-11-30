import type { ViewProps } from "../../kernel/ui";
import { Outside } from "../../shell/Outside";
import { CarePage } from "./CarePage";

/** `#/uxpeople`: People care (empathetic mode). */
export function PeopleUxView(p: ViewProps) {
  if (p.rest.length > 0) return <Outside missing />;
  return <CarePage />;
}
