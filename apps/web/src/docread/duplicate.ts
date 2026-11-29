import { parseFils } from "./money";
import type { FieldKey } from "./types";

/**
 * Has this document been read before? Compared on what a person would
 * compare: the file's hash, then supplier + number + total (+ date),
 * then the same supplier and total within 14 days under another number.
 * Declined and removed readings do not count.
 */
export interface Seen {
  id: string;
  hash: string;
  values: Partial<Record<FieldKey, string>>;
  /** "review" or "drafted" count; the rest are ignored. */
  live: boolean;
}

export type Dup = null | { level: "same-file" | "same-invoice" | "near";
  of: string; text: string };

const key = (s: string | undefined): string =>
  (s ?? "").toLowerCase().replace(/[^a-z0-9؀-ۿ]/g, "");

const day = (iso: string | undefined): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  return m === null ? null : Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!) / 864e5;
};

export function duplicateOf(me: Seen, others: readonly Seen[]): Dup {
  const live = others.filter((o) => o.live && o.id !== me.id);
  const same = live.find((o) => o.hash === me.hash);
  if (same !== undefined) return { level: "same-file", of: same.id,
    text: "This exact file was read before." };
  const sup = key(me.values.supplier), num = key(me.values.number);
  const tot = parseFils(me.values.total ?? "");
  if (sup === "" || tot === null) return null;
  if (num !== "") {
    const inv = live.find((o) => key(o.values.supplier) === sup &&
      key(o.values.number) === num &&
      parseFils(o.values.total ?? "") === tot);
    if (inv !== undefined) return { level: "same-invoice", of: inv.id,
      text: "An invoice with this supplier, number and total was read " +
        `before${me.values.issueDate === inv.values.issueDate
          ? " (same date too)" : ""}.` };
  }
  const d = day(me.values.issueDate);
  const near = live.find((o) => {
    const od = day(o.values.issueDate);
    return key(o.values.supplier) === sup &&
      parseFils(o.values.total ?? "") === tot && d !== null &&
      od !== null && Math.abs(d - od) <= 14;
  });
  return near === undefined ? null : { level: "near", of: near.id,
    text: "The same supplier and total were read within 14 days, under " +
      "another number." };
}

/** A strong match blocks "Prepare draft" until a reason is given. */
export const blocks = (d: Dup): boolean =>
  d !== null && d.level !== "near";
