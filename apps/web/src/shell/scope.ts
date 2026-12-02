import type { Group } from "./commands";

/**
 * The command surface's scoped prefixes (concept D): ">" actions,
 * "@" people, "/" pages, "?" ask. A prefix limits the results to the
 * groups it names and is not part of the words matched.
 */
export type Scope = "all" | "actions" | "people" | "pages" | "ask";

const PREFIX: Readonly<Record<string, Scope>> = {
  ">": "actions", "@": "people", "/": "pages", "?": "ask",
};

export function scopeOf(query: string): { scope: Scope; text: string } {
  const first = query.trimStart().charAt(0);
  const scope = PREFIX[first];
  return scope === undefined ? { scope: "all", text: query }
    : { scope, text: query.trimStart().slice(1).trim() };
}

/** The groups a scope shows. */
const GROUPS: Readonly<Record<Scope, readonly Group[]>> = {
  all: ["answer", "actions", "people", "go", "recent", "demo"],
  actions: ["actions", "demo"],
  people: ["people"],
  pages: ["go", "recent"],
  ask: ["answer", "actions"],
};

/** Display order: the answer first when there are words to answer; with
 * nothing typed, the pages just opened come first. */
export function groupsFor(scope: Scope, text: string, offers = false)
  : readonly Group[] {
  const g = GROUPS[scope];
  // Words that name an action ("renew Aisha's visa") put the action's
  // offer first: Enter runs what was typed, the answer follows it.
  if (scope === "all" && offers && text.trim() !== "") {
    return ["actions", "answer", "people", "go", "recent", "demo"];
  }
  if (scope === "all" && text.trim() === "") {
    return ["recent", "actions", "people", "go"];
  }
  return g;
}

/** The demo-only group shows when the words name a demo or a switch, or
 * when the real results are few (fewer than four). */
const DEMO_WORD = /\b(demo|switch)/i;
const DEMO_SHORT = 4;

export function demoGroupWanted(text: string, realShown: number): boolean {
  return DEMO_WORD.test(text) || realShown < DEMO_SHORT;
}
