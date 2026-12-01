import type { DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import type { DemoData } from "../../demo/data/types";
import type { Lang } from "../../i18n/types";
import type { Viewer } from "./selectors";
import type { FeedbackValue } from "./state";
import { pick, W } from "./words";

/** The acting person: the signed-in one, else the seat's person. */
export function viewerOf(state: DemoState, data: DemoData): Viewer {
  return { id: state.meId ?? personFor(data, state.role),
    role: state.role };
}

/** A person's name in the language, or a plain placeholder when the id
 * is not on the roster (never a crash on a stale link). */
export function nameOf(data: DemoData, id: string, lang: Lang): string {
  const e = data.employees().find((x) => x.id === id);
  return e === undefined ? pick(W.unknown, lang) : e.name[lang];
}

/** The company values the values module keeps in state.perfValues. */
export function valuesOf(state: object): FeedbackValue[] {
  const v = (state as { perfValues?: unknown }).perfValues;
  return Array.isArray(v) ? v as FeedbackValue[] : [];
}

/** Objectives for the goal picker, from the OKR seed (English titles). */
export function goalsOf(data: DemoData): { id: string; title: string }[] {
  return data.okr.seed.objectives.map((o) => ({ id: o.id, title: o.title }));
}
