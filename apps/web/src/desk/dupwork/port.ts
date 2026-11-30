import type { PortAdapterInfo } from "../port";

/**
 * THE WORK-TRACKER PORT (a tracker such as Notion or Jira, LEDGER 24k:
 * design the port, build when accounts exist).
 *
 * The contract is deliberately small. An item carries ONLY:
 *   id, tracker label, team label, title, created date, status.
 * It has no description, no comments, no attachments, no labels typed
 * by people and NO assignee or author: the team (a department) is the
 * smallest unit the radar knows, so it cannot profile a person. A
 * real adapter must drop every other field before it returns, and must
 * not read private boards, direct messages or personal workspaces.
 * The radar finds possible overlap between TEAMS; it never scores or
 * ranks a person.
 */
export type ItemStatus = "open" | "doing" | "done";

export interface TrackerItem {
  /** Stable in the tracker; never a person's id. */
  id: string;
  /** Which tracker or board it sits in ("Sample tracker 1"). */
  tracker: string;
  /** The team (department) label that owns the item. */
  team: string;
  title: string;
  /** ISO date the item was created. */
  created: string;
  status: ItemStatus;
}

export interface WorkTrackerPort {
  adapter: PortAdapterInfo;
  /** The label the screen shows for where the items come from. */
  label: { en: string; ar: string };
  items(): readonly TrackerItem[];
}

/** The keys an item may have: a test pins the adapters' output to it. */
export const ITEM_KEYS = ["id", "tracker", "team", "title", "created",
  "status"] as const;
