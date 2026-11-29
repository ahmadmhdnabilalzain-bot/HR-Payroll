import type { Json, LayerName } from "./config";

/**
 * Structural diff of two resolved configs (spec 3.4): per key path,
 * with the layer that set the new value when the provenance is known.
 * Arrays of `{id}` items are compared item by item.
 */
export interface Change {
  path: string;
  kind: "added" | "removed" | "changed";
  before?: Json;
  after?: Json;
  layer?: LayerName;
}

type Obj = { [k: string]: Json };
const isObj = (v: Json | undefined): v is Obj =>
  v !== null && typeof v === "object" && !Array.isArray(v);
/** An array of `{id}` items (an empty array counts). */
const byId = (v: Json[]): boolean =>
  v.every((x) => isObj(x) && typeof x["id"] === "string");

function walk(a: Json | undefined, b: Json | undefined, path: string,
  out: Change[]): void {
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  if (a === undefined) {
    out.push({ path, kind: "added", after: b as Json });
  } else if (b === undefined) {
    out.push({ path, kind: "removed", before: a });
  } else if (isObj(a) && isObj(b)) {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
    for (const k of keys) {
      walk(a[k], b[k], path === "" ? k : `${path}.${k}`, out);
    }
  } else if (Array.isArray(a) && Array.isArray(b) && byId(a) && byId(b)) {
    const by = (l: Json[]): Map<string, Json> => new Map(l.map((x) =>
      [String((x as Obj)["id"]), x]));
    const am = by(a);
    const bm = by(b);
    for (const id of [...new Set([...am.keys(), ...bm.keys()])].sort()) {
      walk(am.get(id), bm.get(id), `${path}[${id}]`, out);
    }
  } else {
    out.push({ path, kind: "changed", before: a, after: b });
  }
}

export function diffConfig(a: Json, b: Json,
  provenance: Readonly<Record<string, LayerName>> = {}): Change[] {
  const out: Change[] = [];
  walk(a, b, "", out);
  return out.map((c) => {
    const layer = provenance[c.path];
    return layer === undefined ? c : { ...c, layer };
  });
}

const show = (v: Json | undefined): string =>
  v === undefined ? "nothing" : typeof v === "string" ? `"${v}"`
    : JSON.stringify(v);

/** Plain sentences for a reviewer. */
export function summarise(changes: readonly Change[]): string[] {
  return changes.map((c) => {
    const mod = /^modules\.([^.]+)\.enabled$/.exec(c.path);
    if (mod !== null) {
      return `Module ${mod[1]}: ${c.after === true ? "switched on"
        : "switched off"}.`;
    }
    const set = /^modules\.([^.]+)$/.exec(c.path);
    if (set !== null && c.kind !== "changed") {
      const on = (c.kind === "added" ? c.after : c.before) as
        { enabled?: boolean } | undefined;
      return c.kind === "added"
        ? `Module ${set[1]}: set, ${on?.enabled === true ? "on" : "off"}.`
        : `Module ${set[1]}: no longer set (it was ` +
          `${on?.enabled === true ? "on" : "off"}).`;
    }
    if (c.kind === "added") return `${c.path}: added ${show(c.after)}.`;
    if (c.kind === "removed") return `${c.path}: removed ${show(c.before)}.`;
    return `${c.path}: ${show(c.before)} to ${show(c.after)}.`;
  });
}
