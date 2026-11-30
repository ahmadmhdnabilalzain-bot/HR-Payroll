import { words } from "./rules";
import type { Article, Audience, Lang2 } from "./model";
import type { Desk } from "./useDesk";

/** May this seat open this article? Managers see drafts. Requesters
 * see published articles for staff only. The rest see every published
 * article. */
export function mayRead(desk: Desk, a: Article): boolean {
  if (desk.canManage) return true;
  if (!a.published) return false;
  return !desk.isRequester || a.audience !== "customers";
}

/** The text in the page language; the other when this one is empty. */
export function pick(desk: Desk, x: Lang2): { text: string;
  other: boolean } {
  const mine = x[desk.lang].trim();
  if (mine !== "") return { text: mine, other: false };
  return { text: x[desk.lang === "en" ? "ar" : "en"].trim(), other: true };
}

/** Does every typed word start a word of the title, tags or body? */
export function matches(desk: Desk, a: Article, query: string): boolean {
  const q = words(query);
  if (q.length === 0) return true;
  const hay = words([pick(desk, a.title).text, a.tags.join(" "),
    pick(desk, a.body).text].join(" "));
  return q.every((w) => hay.some((h) => h.startsWith(w)));
}

export const AUDIENCES: readonly Audience[] = ["customers", "staff",
  "both"];
