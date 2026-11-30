export interface ParsedLink { screen: string; id: string | null }

export const SCHEME = "mubinflow://";
export const DEFAULT_WEB_BASE = "https://example.invalid/mubinflow";

const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

function fromPath(path: string): ParsedLink | null {
  const clean = path.replace(/^\/+|\/+$/g, "");
  const parts = clean.split("/");
  if (parts.length < 1 || parts.length > 2) return null;
  const [screen, id = null] = parts;
  if (screen === undefined || !SEGMENT.test(screen)) return null;
  if (id !== null && !SEGMENT.test(id)) return null;
  return { screen, id };
}

/** `mubinflow://approvals/a-1` or `https://host/#/approvals/a-1`. */
export function parseLink(url: string): ParsedLink | null {
  if (url.startsWith(SCHEME)) {
    return fromPath(url.slice(SCHEME.length).split(/[?#]/)[0] ?? "");
  }
  const m = /^https:\/\/[^/#?\s]+[^#]*#\/(.*)$/.exec(url);
  if (m === null) return null;
  return fromPath((m[1] ?? "").split("?")[0] ?? "");
}

/** The web item page, e.g. webUrlFor("tasks/t-1") -> base/#/tasks/t-1. */
export function webUrlFor(
  path: string,
  base: string = DEFAULT_WEB_BASE,
): string {
  const clean = path.replace(/^\/+/, "");
  if (clean === "") throw new RangeError("webUrlFor: empty path");
  return `${base.replace(/\/+$/, "")}/#/${clean}`;
}
