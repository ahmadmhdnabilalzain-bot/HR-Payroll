/**
 * Which routes are private links (B3): they open outside the shell and
 * need no sign-in, because the link token is the access. Only a route
 * with a well-formed token segment counts; the view itself then checks
 * the token against the stored hash and refuses otherwise.
 *   joiner:    #/preboarding/join/<token>
 *   candidate: #/candidate/<token>
 */
export const LINK_TOKEN = /^[a-z]{2,8}_[0-9a-f]{32}$/;

export function isPrivateLink(section: string,
  rest: readonly string[]): boolean {
  if (section === "candidate") {
    return rest.length === 1 && LINK_TOKEN.test(rest[0] ?? "");
  }
  return section === "preboarding" && rest.length === 2 &&
    rest[0] === "join" && LINK_TOKEN.test(rest[1] ?? "");
}
