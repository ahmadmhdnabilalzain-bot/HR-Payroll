import type { MessageKey } from "../i18n/t";
import { areasFor } from "./registry";
import type { Viewer } from "./seats";
import type { Area } from "./types";

/**
 * WALK FIX 15: the person's own pages, in plain groups. The Me landing
 * page (me/MeHome.tsx) and the phone's More sheet both read this one
 * list, so the two never disagree. Each id is an existing area; a group
 * shows only the areas this seat can open (`areasFor`), so no link here
 * opens a page the seat could not open from the index.
 */
export interface PersonalGroup {
  id: string;
  label: MessageKey;
  /** Area ids, in the order the group shows them. */
  ids: readonly string[];
}

export const PERSONAL: readonly PersonalGroup[] = [
  { id: "pay", label: "nav.personalPay", ids: ["me.payslips"] },
  { id: "time", label: "nav.personalTime",
    ids: ["me.leave", "me.attendance", "time.my-card"] },
  { id: "requests", label: "nav.personalRequests",
    ids: ["me.expenses", "me.change-details", "requests.asks",
      "requests.access"] },
  { id: "record", label: "nav.personalRecord",
    ids: ["me.profile", "me.documents", "me.sign"] },
  { id: "team", label: "nav.personalTeam",
    ids: ["me.org", "me.team-reviews"] },
];

export interface PersonalPanel {
  id: string;
  label: MessageKey;
  areas: Area[];
}

/** The groups this seat can use, each with its reachable areas. */
export function personalFor(who: Viewer): PersonalPanel[] {
  const reach = areasFor(who);
  return PERSONAL.map((g) => ({
    id: g.id,
    label: g.label,
    areas: g.ids.flatMap((id) => reach.filter((a) => a.id === id)),
  })).filter((g) => g.areas.length > 0);
}

/** The personal areas in order, for the More sheet's top rows. */
export function personalAreas(who: Viewer): Area[] {
  return personalFor(who).flatMap((g) => g.areas);
}
