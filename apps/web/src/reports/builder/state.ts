import type { Role } from "../../demo/state";
import {
  BUILDER_INITIAL,
  type BuilderAction,
  type BuilderLogEntry,
  type BuilderSlice,
} from "./types";

export { BUILDER_INITIAL };

/**
 * The report builder's own state, append-only like the ledger's: a
 * saved view or a feed token is added, never edited in place (a share
 * replaces the list of seats on that one view; a revoke sets a flag),
 * and every action adds one line to the log. Ids come from `next`:
 * `rbv-N` for a view, `rbt-N` for a token. Nothing here holds a figure.
 */

/** Reports are HR's and the General manager's, so a view is shared by
 * seat (base role) with these two only, never with a person. */
export const SHAREABLE_ROLES: readonly Role[] = ["hr", "gm"];

type Slice = BuilderSlice["rbuilder"];
type Held = BuilderSlice & { role: Role };

/** The latest date this slice has seen (the demo's own clock only):
 * an action with no date of its own is stamped with it. */
function lastDate(r: Slice): string {
  const dates = [...r.log.map((l) => l.at),
    ...r.views.map((v) => v.on), ...r.tokens.map((t) => t.on)]
    .filter((d) => d !== "");
  return dates.sort().at(-1) ?? "";
}

const entry = (r: Slice, by: string, role: Role, at: string,
  text: string): BuilderLogEntry =>
  ({ seq: r.log.length + 1, at, by, role, text });

/** The seats a share keeps: shareable, not the owner's, no repeats. */
export const cleanShare = (owner: Role, to: readonly Role[]): Role[] =>
  SHAREABLE_ROLES.filter((x) => x !== owner && to.includes(x));

export function reduceBuilder<S extends Held>(s: S, a: BuilderAction): S {
  const r = s.rbuilder;
  const put = (next: Partial<Slice>, e: BuilderLogEntry): S =>
    ({ ...s, rbuilder: { ...r, ...next, log: [...r.log, e] } });
  switch (a.type) {
    case "rb-set":
      return put({ on: a.on }, entry(r, s.role, s.role, lastDate(r),
        a.on ? "Switched the report builder on."
          : "Switched the report builder off."));
    case "rb-view-save": {
      const id = `rbv-${r.next}`;
      const v = { ...a.view, id,
        sharedWith: cleanShare(a.view.role, a.view.sharedWith) };
      return put({ views: [v, ...r.views], next: r.next + 1 },
        entry(r, a.view.by, a.view.role, a.view.on,
          `Saved the view ${a.view.name} (${id}).`));
    }
    case "rb-view-remove": {
      const v = r.views.find((x) => x.id === a.id);
      if (v === undefined) return s;
      return put({ views: r.views.filter((x) => x.id !== a.id) },
        entry(r, s.role === v.role ? v.by : s.role, s.role, lastDate(r),
          `Removed the view ${v.name} (${v.id}).`));
    }
    case "rb-view-share": {
      const v = r.views.find((x) => x.id === a.id);
      if (v === undefined) return s;
      const to = cleanShare(v.role, a.sharedWith);
      return put({ views: r.views.map((x) => x.id === a.id
        ? { ...x, sharedWith: to } : x) },
      entry(r, v.by, s.role, lastDate(r), to.length === 0
        ? `Stopped sharing the view ${v.name} (${v.id}).`
        : `Shared the view ${v.name} (${v.id}) with ${to.join(", ")}.`));
    }
    case "rb-token-add": {
      const id = `rbt-${r.next}`;
      return put({ tokens: [{ ...a.token, id, revoked: false },
        ...r.tokens], next: r.next + 1 },
      entry(r, a.token.by, s.role, a.token.on,
        `Added the feed token ${id} for ${a.token.client}.`));
    }
    case "rb-token-revoke": {
      const t = r.tokens.find((x) => x.id === a.id);
      if (t === undefined || t.revoked) return s;
      return put({ tokens: r.tokens.map((x) => x.id === a.id
        ? { ...x, revoked: true } : x) },
      entry(r, t.by, s.role, lastDate(r),
        `Revoked the feed token ${t.id} (${t.client}).`));
    }
    case "rb-export":
      return put({}, entry(r, a.by, a.role, a.on,
        `Downloaded ${a.what} as ${a.format}.`));
  }
}
