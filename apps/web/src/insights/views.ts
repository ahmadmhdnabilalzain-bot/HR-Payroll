/** STUB: the views slice. The slice agent replaces this file. */
export interface ViewsSlice { insViews: unknown[]; insViewsNext: number }
export const VIEWS_INITIAL: ViewsSlice = { insViews: [], insViewsNext: 1 };
export type ViewsAction = { type: "insights-views"; event: { kind: string;
  by: string; on: string } };
export const VIEWS_ACTIONS = ["insights-views"] as const;
export function reduceViews<S extends ViewsSlice>(s: S, _a: ViewsAction): S {
  return s;
}
