/**
 * A route as a pattern, never a URL with ids. The query and the
 * fragment are cut off and every segment that could carry a value
 * becomes `:id`.
 *
 * `trusted` is for a pattern the router itself produced
 * (`/v1/pay-runs/:id`): lower-case words with hyphens and `:name`
 * placeholders stay. An address typed or built by a person is not
 * trusted: only a single short lower-case word stays, so a slug such as
 * `ahmed-khan` or a record number cannot get through. A value that is
 * not a path at all becomes `unknown`.
 */
const PLACEHOLDER = /^:[A-Za-z][A-Za-z0-9_]{0,30}$/u;
const WORD = /^(?:[a-z]{1,20}|v\d{1,2})$/u;
const HYPHEN_WORD = /^(?:[a-z]{1,16}(?:-[a-z]{1,16}){0,3}|v\d{1,2})$/u;

export function routePattern(input: unknown, trusted = false): string {
  if (typeof input !== "string") return "unknown";
  const path = input.replace(/^[a-z]+:\/\/[^/]*/iu, "").split(/[?#]/u)[0]
    ?? "";
  if (!path.startsWith("/") || path.length > 300) return "unknown";
  const word = trusted ? HYPHEN_WORD : WORD;
  const parts = path.split("/").slice(1, 13).map((seg) =>
    seg === "" || seg === "*" || word.test(seg) ||
      (trusted && PLACEHOLDER.test(seg)) ? seg : ":id");
  return `/${parts.join("/")}`;
}
