import type { Json, Layer, LayerName } from "./config";

/**
 * Layer merge (spec 3.3), lowest layer first: base < sector <
 * sub-profile < client.
 *
 * - objects deep-merge, scalars replace;
 * - arrays replace, except an array of `{id}` items, which a patch may
 *   change with `{ "$add": [...], "$remove": ["id"], "$set": { "id":
 *   { ...fields } } }` (applied in that order);
 * - a base lock stops a lower layer from weakening a value;
 * - every leaf records the layer that set it.
 *
 * Pure: nothing passed in is changed.
 */

export type Lock =
  | { path: string; rule: "fixed" }
  | { path: string; rule: "min" | "max"; value: number }
  | { path: string; rule: "true" };

export interface LayerInput {
  name: LayerName;
  id: string;
  version: string;
  config: Layer;
  /** Locks declared by this layer; they bind every layer above it. */
  locks?: readonly Lock[];
}

export interface MergeError {
  layer: string;
  key: string;
  message: string;
}

export interface Merged {
  value: Json;
  /** Dotted path to the name of the layer that set the leaf. */
  provenance: Record<string, LayerName>;
  errors: MergeError[];
}

type Obj = { [k: string]: Json };
const isObj = (v: Json | undefined): v is Obj =>
  v !== null && typeof v === "object" && !Array.isArray(v);

const PATCH_KEYS = ["$add", "$remove", "$set"] as const;
const isPatch = (v: Obj): boolean =>
  Object.keys(v).length > 0 &&
  Object.keys(v).every((k) => (PATCH_KEYS as readonly string[]).includes(k));

const clone = <T extends Json>(v: T): T =>
  JSON.parse(JSON.stringify(v)) as T;

function at(v: Json | undefined, path: string): Json | undefined {
  let cur: Json | undefined = v;
  for (const part of path.split(".")) {
    if (!isObj(cur)) return undefined;
    cur = cur[part];
  }
  return cur;
}

const same = (a: Json | undefined, b: Json | undefined): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

type Ctx = {
  layer: LayerName;
  prov: Record<string, LayerName>;
  errors: MergeError[];
};

function mark(v: Json, path: string, c: Ctx): void {
  if (isObj(v)) {
    for (const [k, x] of Object.entries(v)) mark(x, `${path}.${k}`, c);
    if (Object.keys(v).length === 0) c.prov[path] = c.layer;
  } else c.prov[path] = c.layer;
}

type Item = Obj & { id: Json };
const itemsOf = (v: Json | undefined): Item[] =>
  Array.isArray(v) ? v.filter((x): x is Item => isObj(x) &&
    typeof x["id"] === "string") : [];

function patchArray(base: Json[], p: Obj, path: string, c: Ctx): Json[] {
  let out = base.map(clone);
  const ids = (): Set<string> => new Set(itemsOf(out)
    .map((x) => String(x.id)));
  const add = p["$add"];
  if (Array.isArray(add)) {
    for (const item of add) {
      const id = isObj(item) ? String(item["id"]) : "";
      if (ids().has(id)) c.errors.push({ layer: c.layer, key: path,
        message: `$add: id "${id}" already exists` });
      else {
        out.push(clone(item));
        mark(item, `${path}[${id}]`, c);
      }
    }
  }
  const rm = p["$remove"];
  if (Array.isArray(rm)) {
    for (const id of rm) {
      if (!ids().has(String(id))) c.errors.push({ layer: c.layer,
        key: path, message: `$remove: no id "${String(id)}"` });
      out = out.filter((x) => !(isObj(x) && x["id"] === id));
      c.prov[`${path}[${String(id)}]`] = c.layer;
    }
  }
  const set = p["$set"];
  if (isObj(set)) {
    for (const [id, fields] of Object.entries(set)) {
      const i = out.findIndex((x) => isObj(x) && x["id"] === id);
      if (i < 0 || !isObj(out[i]) || !isObj(fields)) {
        c.errors.push({ layer: c.layer, key: path,
          message: `$set: no id "${id}"` });
        continue;
      }
      out[i] = mergeValue(out[i], fields, `${path}[${id}]`, c) as Json;
    }
  }
  return out;
}

function mergeValue(base: Json | undefined, patch: Json, path: string,
  c: Ctx): Json {
  if (isObj(patch)) {
    if (Array.isArray(base) && isPatch(patch)) {
      return patchArray(base, patch, path, c);
    }
    if (isObj(base)) {
      const out: Obj = { ...base };
      for (const [k, v] of Object.entries(patch)) {
        out[k] = mergeValue(base[k], v, path === "" ? k : `${path}.${k}`,
          c);
      }
      return out;
    }
  }
  const v = clone(patch);
  mark(v, path, c);
  if (Array.isArray(v)) {
    for (const it of itemsOf(v)) mark(it, `${path}[${String(it.id)}]`, c);
  }
  return v;
}

function breaks(lock: Lock, now: Json | undefined,
  before: Json | undefined): string | null {
  switch (lock.rule) {
    case "fixed": return same(now, before) ? null : "is fixed above";
    case "true": return now === true ? null : "must stay on";
    case "min": return typeof now === "number" && now >= lock.value ? null
      : `may not go below ${lock.value}`;
    case "max": return typeof now === "number" && now <= lock.value ? null
      : `may not go above ${lock.value}`;
  }
}

export function mergeLayers(layers: readonly LayerInput[]): Merged {
  const ctx: Ctx = { layer: "base", prov: {}, errors: [] };
  const locks: Lock[] = [];
  let value: Json = {};
  layers.forEach((l, i) => {
    ctx.layer = l.name;
    const before = value;
    value = mergeValue(value, l.config, "", ctx);
    if (i > 0) {
      for (const lock of locks) {
        if (at(l.config, lock.path) === undefined) continue;
        const why = breaks(lock, at(value, lock.path), at(before, lock.path));
        if (why !== null) ctx.errors.push({ layer: `${l.name}:${l.id}`,
          key: lock.path, message: `${lock.path} ${why}` });
      }
    }
    locks.push(...(l.locks ?? []));
  });
  return { value, provenance: ctx.prov, errors: ctx.errors };
}
