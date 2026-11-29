/**
 * The arrow between two steps of a trail ("A to B to C"): it points
 * the reading way, so right to left it points left. Read at draw time
 * from the page's direction (the language switch sets it).
 */
export function trailArrow(): "→" | "←" {
  return typeof document !== "undefined" &&
    document.documentElement.dir === "rtl" ? "←" : "→";
}
