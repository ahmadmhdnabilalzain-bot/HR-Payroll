import type { MessageKey, T } from "../i18n/t";
import type { RotTpl, ShiftsState } from "../demo/shifts-state";

/**
 * The rotation templates the demo starts with: named cycles of shift
 * codes, one for each day. The cycle counts calendar days from the
 * start date, so a week-based cycle starts on a Monday. They are
 * samples of the fictional bank; the company defines its own.
 */
export interface BuiltinTpl {
  id: string;
  name: MessageKey;
  note: MessageKey;
  days: readonly (string | null)[];
}

const D = "S-DAY";
const run = (n: number, s: string | null): (string | null)[] =>
  Array.from({ length: n }, () => s);

export const BUILTIN_TPLS: readonly BuiltinTpl[] = [
  { id: "rot-4-2", name: "rot.t42", note: "rot.t42n",
    days: [...run(4, D), ...run(2, null)] },
  { id: "rot-6-1", name: "rot.t61", note: "rot.t61n",
    days: [...run(6, D), null] },
  { id: "rot-ab", name: "rot.tab", note: "rot.tabn",
    days: [...run(5, "S-EARLY"), ...run(2, null), ...run(5, "S-LATE"),
      ...run(2, null)] },
  { id: "rot-night", name: "rot.tnight", note: "rot.tnightn",
    days: [...run(4, "S-NIGHT"), ...run(3, null)] },
];

export interface TplView {
  id: string;
  name: string;
  note: string;
  days: (string | null)[];
  builtin: boolean;
  clonedFrom: string | null;
}

/** The templates to pick from: the built-in ones, then the demo's own. */
export function templatesOf(s: ShiftsState, tr: T): TplView[] {
  const own = (s.tpls ?? []).map((x: RotTpl): TplView => ({ id: x.id,
    name: x.name, note: x.note, days: [...x.days], builtin: false,
    clonedFrom: x.clonedFrom }));
  return [...BUILTIN_TPLS.map((x): TplView => ({ id: x.id,
    name: tr(x.name), note: tr(x.note), days: [...x.days], builtin: true,
    clonedFrom: null })), ...own];
}
