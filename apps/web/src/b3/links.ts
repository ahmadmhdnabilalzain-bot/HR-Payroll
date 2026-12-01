/**
 * Which routes are private links (B3): they open outside the shell and
 * need no sign-in. A joiner's link is `#/preboarding/join/<token>`; a
 * candidate's is `#/candidate/<token>`. Anything else is a normal page.
 */
export function isPrivateLink(section: string,
  rest: readonly string[]): boolean {
  if (section === "candidate") return true;
  return section === "preboarding" && rest[0] === "join";
}
