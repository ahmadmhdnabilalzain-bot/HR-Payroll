import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import type { Tile } from "../home/board/tiles";
import { areaHref } from "../home/inbox/model";
import { roleIds, roleRows, roleLabel, stateNote } from "./source";

/**
 * The Home tile of the regulated-role register: how many listed roles
 * have no record or a record that ends soon, and the worst one named
 * (the role, not the person). Its own count; never part of "Waiting
 * for a decision". Only while the module is on for the tenant.
 */
export function rolesTile(d: DemoData, s: DemoState): Tile {
  const rows = roleRows(d.payCalendar().asOf, roleIds(s));
  const open = rows.filter((r) => r.state !== "on-file");
  const missing = open.filter((r) => r.state === "missing");
  const worst = [...missing, ...open.filter((r) => r.state === "expires")
    .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0))][0];
  return { id: "regulated", title: "Regulated roles", count: open.length,
    unit: `of ${rows.length} roles`,
    status: missing.length > 0 ? "action" : open.length > 0 ? "watch"
      : "ok",
    worst: worst === undefined ? "Every listed role has a record on file"
      : `${roleLabel(worst.roleId)}: ${stateNote(worst).toLowerCase()}`,
    facts: [`${missing.length} missing`, `${open.length - missing.length} ` +
      "ending soon"],
    href: areaHref({ data: d, state: s }, "regroles.register"),
    link: "Open the register",
    due: worst?.daysLeft ?? null };
}
