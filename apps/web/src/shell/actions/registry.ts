import { bestFit, parse, words } from "./text";
import type { ActionCtx, ActionDef, Offer } from "./types";

/**
 * The palette's action registry. A module registers its actions once
 * (`registerAction`); the palette asks for offers for what was typed.
 * Registering the same id again replaces it (hot reload, tests).
 */
const defs = new Map<string, ActionDef>();

export function registerAction(def: ActionDef): void {
  defs.set(def.id, def);
}

export function unregisterAction(id: string): void {
  defs.delete(id);
}

export const registeredActions = (): ActionDef[] => [...defs.values()];

/** The ids of the actions this viewer may use (for the role tests). */
export const allowedIds = (ctx: ActionCtx): string[] =>
  registeredActions().filter((d) => d.can(ctx)).map((d) => d.id);

/**
 * Every offer for the typed text, best first. A query of one word never
 * runs an action's parser: one word keeps finding pages first.
 */
export function offersFor(ctx: ActionCtx, text: string): Offer[] {
  const q = parse(text);
  if (q.words.length < 2) return [];
  return registeredActions().filter((d) => d.can(ctx))
    .flatMap((d) => d.offers(ctx, q))
    .filter((o) => !(o.changesState && ctx.state.readOnly))
    .sort((a, b) => b.score - a.score);
}

/**
 * When nothing fits: the example phrases closest to what was typed
 * (words shared or one slip away), from the actions this viewer may use.
 */
export function nearest(ctx: ActionCtx, text: string, max = 3): string[] {
  const typed = words(text);
  /* The examples name a placeholder person; say one who is on this
   * tenant's payroll instead. */
  const first = ctx.data.employees()[0]?.name[ctx.lang]?.split(" ")[0];
  const all = registeredActions().filter((d) => d.can(ctx))
    .flatMap((d) => d.examples)
    .map((e) => first === undefined ? e : e.replace("Ahmad", first));
  const scored = all.map((e) => ({ e, v: typed.reduce((n, w) =>
    n + bestFit(w, words(e)), 0) }));
  const best = scored.filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v).map((x) => x.e);
  return (best.length > 0 ? best : all).slice(0, max);
}
