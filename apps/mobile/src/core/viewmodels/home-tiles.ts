import type { HomeJob, HomeView, JobId } from "../views";
import { keyText, type KeyText } from "./keys";

export interface HomeTile {
  id: JobId;
  label: KeyText;
  /** "3", "99+", or null when there is nothing to count. */
  badge: string | null;
}

export const BADGE_CAP = 99;

/** The six everyday jobs, in the order of the 3 x 2 grid. */
export const EVERYDAY_JOBS: readonly JobId[] = [
  "today", "leave", "payslips", "requests", "sign", "papers",
];

export function badgeText(count: number | null): string | null {
  if (count === null || count <= 0) return null;
  return count > BADGE_CAP ? `${BADGE_CAP}+` : String(count);
}

/** Tiles in the order the API gives them (the role's own list). */
export function homeTiles(home: HomeView): HomeTile[] {
  return home.jobs.map((j) => ({
    id: j.id,
    label: keyText(`home.tile.${j.id}`),
    badge: badgeText(j.badge),
  }));
}

/** Whether the person has a job on their Home (the clock card needs
 *  "today"). */
export function hasJob(jobs: readonly HomeJob[], id: JobId): boolean {
  return jobs.some((j) => j.id === id);
}

/**
 * Splits the person's jobs for the Home screen. The grid takes the
 * everyday jobs in EVERYDAY_JOBS order; every other job goes to the
 * "More" list in the order the API gives it.
 */
export function splitJobs(jobs: readonly HomeJob[]): {
  grid: HomeJob[]; more: HomeJob[];
} {
  const grid: HomeJob[] = [];
  for (const id of EVERYDAY_JOBS) {
    const j = jobs.find((x) => x.id === id);
    if (j !== undefined) grid.push(j);
  }
  const more = jobs.filter((j) => !EVERYDAY_JOBS.includes(j.id));
  return { grid, more };
}

/**
 * Initials for an avatar: the first letter of the first two words of
 * the name ("Sara Ahmed Ali" -> "SA"; "سارة أحمد" -> "سأ").
 */
export function initialsOf(name: string): string {
  return name.trim().split(/\s+/).filter((w) => w !== "")
    .slice(0, 2)
    .map((w) => Array.from(w)[0] ?? "")
    .join("")
    .toUpperCase();
}
