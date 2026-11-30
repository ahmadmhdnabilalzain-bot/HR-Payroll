import type { HomeView, JobId } from "../views";
import { keyText, type KeyText } from "./keys";

export interface HomeTile {
  id: JobId;
  label: KeyText;
  /** "3", "99+", or null when there is nothing to count. */
  badge: string | null;
}

export const BADGE_CAP = 99;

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
