import type { Route } from "../demo/route";
import type { Role } from "../demo/state";

/**
 * Where the phone's one-tap clock button may appear. The button acts
 * on the signed-in person's own day, so it shows only where that day is
 * the subject: on Home and on the person's own Me time pages. Two
 * screens already carry the full clock card (employee Home, Me > Clock),
 * so the button stays off them. Other people's records, lists, forms,
 * Setup and every other page get no button.
 */

/** The Me pages that are about the person's own time. */
export const OWN_TIME_PAGES: readonly string[] = ["attendance", "timecard"];

export function phoneClockShows(
  route: Pick<Route, "section" | "rest" | "unknown">,
  role: Role,
): boolean {
  if (route.unknown === true) return false;
  if (route.section === "home") return role !== "employee";
  if (route.section === "me") {
    return OWN_TIME_PAGES.includes(route.rest[0] ?? "");
  }
  return false;
}

const NOT_TEXT = new Set(["button", "checkbox", "color", "file", "hidden",
  "image", "radio", "range", "reset", "submit"]);

/**
 * A field that takes typed text. While one has focus (the on-screen
 * keyboard is up) the phone button steps aside so it never covers it.
 */
export function isTextEntry(el: Element | null): boolean {
  if (el === null) return false;
  if (el instanceof HTMLTextAreaElement) return true;
  if (el instanceof HTMLInputElement) return !NOT_TEXT.has(el.type);
  return el instanceof HTMLElement && el.isContentEditable === true;
}
