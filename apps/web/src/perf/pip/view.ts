import type { DemoData } from "../../demo/data/types";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import type { Lang } from "../../i18n/types";
import type { Who } from "./rules";

/** The person the screen acts for: the seat's person, from the demo. */
export function useWho(): Who {
  const { data, state } = useDemo();
  return { by: personFor(data, state.role), role: state.role };
}

/** The employee's line manager (the id), or null (the General manager). */
export const lineManagerOf = (d: DemoData, id: string): string | null =>
  d.grades.reportsTo(id)?.manager?.employeeId ?? null;

/** A person's name in the language, or their id when not on the roster. */
export function nameOf(d: DemoData, id: string, lang: Lang): string {
  return d.people.person(id)?.name[lang] ?? id;
}
