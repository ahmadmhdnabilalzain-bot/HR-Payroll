import { clean } from "./clean";
import { PLACE_KINDS, type Place, type PlaceFields, type StockState }
  from "./model";
import type { Why } from "./plan";
import { SEED_PLACES } from "./seed";
import { placeOf, world } from "./world";

export type PlaceAction =
  | { type: "stk-place-add"; fields: PlaceFields; by: string; on: string }
  | { type: "stk-place-edit"; id: string; fields: PlaceFields; by: string };
export const PLACE_TYPES = ["stk-place-add", "stk-place-edit"] as const;

/** A seeded place is history: shown, never edited. */
export const isSeedPlace = (id: string): boolean =>
  SEED_PLACES.some((p) => p.id === id);

/** The place as a person reads it: its code, then its name. */
export const placeLabel = (p: Place, lang: "en" | "ar"): string =>
  `${p.code} ${lang === "ar" && p.nameAr !== "" ? p.nameAr : p.name}`;

/** Has any movement or transfer touched the place, or does another
 * place sit inside it? Then its kind and parent are fixed. */
export function placeUsed(s: StockState, id: string): boolean {
  const w = world(s);
  return w.moves.some((m) => m.locId === id) ||
    w.xfers.some((x) => x.from === id || x.to === id) ||
    w.places.some((p) => p.parent === id);
}

/** The parent rule for each kind: which kinds may hold it. */
const PARENTS: Record<Place["kind"], readonly Place["kind"][]> = {
  warehouse: [], location: ["warehouse"], bin: ["location", "warehouse"] };

/** The fields of a place, cleaned; a code for what is wrong, or ok.
 * `except` is the place being edited ("" when adding). */
export function placeFieldsOk(s: StockState, f: PlaceFields,
  except: string): { ok: true; fields: PlaceFields } |
  { ok: false; why: Why } {
  const w = world(s);
  const bad = (why: Why) => ({ ok: false as const, why });
  const code = clean(f.code, 100).toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z0-9][A-Z0-9-]{0,19}$/.test(code)) return bad("place-code");
  if (w.places.some((p) => p.id !== except && p.code === code)) {
    return bad("place-code");
  }
  const name = clean(f.name, 200);
  if (name === "") return bad("place-name");
  if (!PLACE_KINDS.includes(f.kind)) return bad("place-bad-parent");
  const parent = f.parent === "" ? null : f.parent;
  if (f.kind === "warehouse") {
    if (parent !== null) return bad("place-bad-parent");
  } else {
    const up = parent === null ? undefined : placeOf(w, parent);
    if (up === undefined || !PARENTS[f.kind].includes(up.kind)) {
      return bad("place-bad-parent");
    }
    for (let at: Place | undefined = up; at !== undefined;
      at = at.parent === null ? undefined : placeOf(w, at.parent)) {
      if (at.id === except) return bad("place-bad-parent");
    }
  }
  const was = placeOf(w, except);
  if (was !== undefined && (was.kind !== f.kind || was.parent !== parent)
    && placeUsed(s, except)) return bad("place-used");
  return { ok: true, fields: { code, name, nameAr: clean(f.nameAr, 200),
    kind: f.kind, parent } };
}

/** Why a place step is refused, or null: the one check the form and the
 * reducer share. Seeded places cannot be edited. */
export function planPlace(s: StockState, a: PlaceAction):
  { ok: true; fields: PlaceFields } | { ok: false; why: Why } {
  if (a.type === "stk-place-add") return placeFieldsOk(s, a.fields, "");
  if (isSeedPlace(a.id) || !s.places.some((p) => p.id === a.id)) {
    return { ok: false, why: "not-found" };
  }
  return placeFieldsOk(s, a.fields, a.id);
}

/** The next state for a place step, or null when it is refused. */
export function reducePlace(p: StockState, a: PlaceAction):
  StockState | null {
  const r = planPlace(p, a);
  if (!r.ok) return null;
  if (a.type === "stk-place-add") {
    return { ...p, places: [...p.places, { id: `place-${p.next.place}`,
      ...r.fields, by: a.by, on: a.on }],
    next: { ...p.next, place: p.next.place + 1 } };
  }
  return { ...p, places: p.places.map((x) => x.id === a.id
    ? { ...x, ...r.fields } : x) };
}
