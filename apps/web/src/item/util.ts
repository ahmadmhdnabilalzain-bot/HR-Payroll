import type { DemoData } from "../demo/data/types";

/** A person's name in English ("" when the id names no one). */
export const nameOf = (d: DemoData, id: string | null): string =>
  id === null ? "" : d.people.person(id)?.name.en ?? "";

/** A person's job title in English. */
export const jobOf = (d: DemoData, id: string | null): string =>
  id === null ? "" : d.people.person(id)?.role.en ?? "";

/** Whole days from one ISO date to another. */
export function daysBetween(from: string, to: string): number {
  const t = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)),
    Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
  return Math.round((t(to) - t(from)) / 86400000);
}
