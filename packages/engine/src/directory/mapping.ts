import type {
  DirAttrMap,
  GroupSeatMap,
  WinnerMap,
} from "./types";

/**
 * The defaults of the mapping: which directory attribute feeds which
 * field, which directory group is which seat, and which side wins a
 * field that differs. The seats are the access roles of the seat model
 * (setup/access), reused by id, never invented here. A field with no
 * winner is flagged, not applied.
 */
export const DIR_SEAT_IDS = ["employee", "line-manager", "hr-officer",
  "hr-manager", "finance-manager", "finance-clerk", "finance-read-only",
  "general-manager", "it-administrator", "it-support", "auditor"] as const;

export const DIR_DEFAULT_ATTRS: DirAttrMap = {
  displayName: "name",
  mail: "email",
  department: "department",
  jobTitle: "jobTitle",
  manager: "managerNumber",
  groups: "seat",
};

export const DIR_DEFAULT_WINNERS: WinnerMap = {
  name: "directory",
  email: "directory",
  department: "hr",
  jobTitle: "hr",
  managerNumber: "flag",
  seat: "flag",
};

/** Fictional directory groups, one per seat. */
export const DIR_DEFAULT_GROUP_SEATS: GroupSeatMap = Object.fromEntries(
  DIR_SEAT_IDS.map((seat) => [`zarqan-grp-${seat}`, seat]));

/** The seat a set of directory groups gives: the first mapped group in
 * name order, or "" when none is mapped. */
export function seatOfGroups(groups: readonly string[],
  map: GroupSeatMap): string {
  for (const g of [...groups].sort()) {
    const seat = map[g];
    if (seat !== undefined) return seat;
  }
  return "";
}

/** The directory groups that give a seat, in name order. */
export function groupsOfSeat(seat: string, map: GroupSeatMap): string[] {
  return Object.keys(map).filter((g) => map[g] === seat).sort();
}
