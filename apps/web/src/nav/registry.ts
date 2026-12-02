import type { Role, Section } from "../demo/state";
import type { MessageKey } from "../i18n/t";
import type { IconName } from "../ui/Icon";
import { featureAreaOn, featureOn } from "../feature-switch/mirror";
import { moduleOn } from "../intel/modules";
import { moduleOnById } from "../intel/people/flag";
import { b6AreaOn } from "../b6/gate";
import { talentAreaOn } from "../talentx/switch/mirror";
import { hireplusAreaOn } from "../hireplus/mirror";
import { xtraAreaOn } from "../engage/xtra/mirror";
import { perfAreaOn } from "../perf/switches/mirror";
import { finAreaOn } from "../finswitch/mirror";
import { areaOn } from "../tenant/modules";
import { hookRouteAllowed } from "../setup/access/hookGate";
import { VIEWS } from "../views";
import { ALL_AREAS } from "./areas";
import { GROUPS } from "./groups";
import { asSeat, grantsOpen, type GrantId, type Viewer } from "./seats";
import { supportPathOpen } from "./support-route-guard";
import type { Area, AreaRoute, Group, NavCtx, SectionId } from "./types";

/** The bar per role (navigation map, section 1): fixed for a session. */
const BAR: Record<Role, readonly SectionId[]> = {
  hr: ["home", "people", "time", "pay", "reports", "setup"],
  gm: ["home", "people", "time", "pay", "reports", "setup"],
  it: ["home", "people", "time", "reports", "setup"],
  manager: ["home", "pay", "time", "requests", "me"],
  employee: ["home", "pay", "time", "requests", "me"],
};

/**
 * The IT manager runs access and connections: every Setup area HR can
 * reach is theirs too (WP8 and WP9 list only hr and gm), except an
 * area marked `noIt` (it shows people's pay or records). People and
 * Reports areas must name "it" themselves (no company pay).
 */
export function roleAllows(a: Area, who: Viewer): boolean {
  const seat = asSeat(who);
  // A support seat opens only what its route map lists (deny by default).
  if (seat.support !== undefined) {
    return featureOn("support-access") && typeof a.route !== "function" &&
      supportPathOpen(seat.support, a.route);
  }
  // A module the company has switched off leaves no area (24q rule 3).
  if (seat.hidden?.includes(a.id) === true) return false;
  // A read-only seat (the chairman) reaches only what its grants list.
  if (seat.readOnly === true) return grantsOpen(seat.grants, a.id);
  const role = seat.role;
  if (a.roles === undefined || a.roles.includes(role)) return true;
  if (role === "it" && a.section === "setup" && a.noIt !== true &&
    a.roles.includes("hr")) return true;
  // The seat's grants (nav/seats.ts) open areas by id.
  return grantsOpen(seat.grants, a.id);
}

const keyOf = (r: AreaRoute): string[] => [r.section, ...(r.rest ?? [])];

/**
 * The security pages a Feature switches setting gates. A switched-off
 * page is refused by URL as well as hidden from the navigation.
 */
const SWITCHED_PAGES: ReadonlySet<string> = new Set([
  "setup.security-ip", "setup.security-sign-in-code",
  "setup.security-support", "setup.security-uae-pass",
]);

/** False only for a gated page whose Feature switches setting is off. */
const pageSwitchOn = (a: Area): boolean =>
  !SWITCHED_PAGES.has(a.id) || featureAreaOn(a.id);

/**
 * Route sections whose views open whatever path they are handed: a
 * path no area names is judged by the area named here (the section's
 * front page). Other sections (People, Time, Home) check the person
 * themselves, so an unnamed path there is left to the view.
 */
/**
 * The sections of the switched feature modules (projects, forecast and
 * demo connectors). A section root's role rule also refuses its own
 * sub-pages by URL for the seats it excludes; other sections keep their
 * existing rules, so no other page's access moves.
 */
const NEW_FEATURE_SECTIONS: readonly string[] = ["projects", "forecast",
  "feature-switches", "demo-connectors"];

const UNLISTED: Partial<Record<Section, string>> = {
  "pay-run": "pay.run", reports: "reports.all", setup: "setup.company",
  me: "me.profile", intel: "intel.whatif", readers: "time.readers",
  b6: "b6.switches",
  // Pay to several accounts: a bare route is judged by its area, so a
  // URL the seat may not open is refused by the guard, not the page.
  "acct-split": "pay.acct-split", "acct-split-me": "me.acct-split",
  bankchan: "bankchan.page",
};

/**
 * The shell's one route guard: may this role open this path? The
 * live area whose static route is the longest prefix of the path
 * decides (a record follows its list); when several areas share that
 * route, any of them may let the role in. An area at a section's bare
 * front (`#/people`) does not match deeper paths. Per-viewer routes
 * ("my payslip") are left to the view, which checks the person.
 */
export function mayOpen(role: Viewer, r: AreaRoute): boolean {
  // A support seat is judged by the support route map alone.
  const support = asSeat(role).support;
  if (support !== undefined) {
    return featureOn("support-access") && supportPathOpen(support, r);
  }
  const path = keyOf(r);
  let best: Area[] = [];
  let len = 0;
  for (const a of ALL_AREAS) {
    if (a.status !== "live" || typeof a.route === "function") continue;
    const k = keyOf(a.route);
    if (k.length < 2 || k.length > path.length || k.length < len) continue;
    if (!k.every((x, i) => path[i] === x)) continue;
    if (k.length > len) best = [];
    len = k.length;
    best.push(a);
  }
  // A module switched off hides its areas but not its route: the page
  // answers "not on for your company" itself (spec 2.7 rule 4).
  const seat = { ...asSeat(role), hidden: [] as readonly string[] };
  if (best.length > 0) {
    return best.some((a) => pageSwitchOn(a) && roleAllows(a, seat));
  }
  // A section root whose one area has a one-segment route (for example
  // #/forecast): the area's role rule decides, so a seat it excludes is
  // refused by URL and not only by the view.
  const root = ALL_AREAS.filter((a) => a.status === "live" &&
    typeof a.route !== "function" &&
    NEW_FEATURE_SECTIONS.includes(a.route.section) &&
    keyOf(a.route).length >= 1 &&
    keyOf(a.route).length <= path.length &&
    keyOf(a.route).every((x, i) => path[i] === x));
  if (root.length > 0) return root.some((a) => roleAllows(a, seat));
  const front = UNLISTED[r.section] ?? HIRE_FRONTS[r.section];
  if (front === undefined) return true;
  const a = ALL_AREAS.find((x) => x.id === front);
  return a !== undefined && roleAllows(a, role);
}

/**
 * The bare front of each hiring extra's section (`#/hire-stages`, and
 * so on). Their areas have one-part routes, which the longest-prefix
 * match above skips, so the front is checked against its own area here.
 * Without this a refused seat would open the page by typing the URL.
 */
const HIRE_FRONTS: Partial<Record<string, string>> = {
  "hire-stages": "hireplus.stages.editor",
  "internal-jobs": "hireplus.internal.board",
  "job-boards": "hireplus.boards.list",
  "verify-orders": "hireplus.verifylink.orders",
  "hire-extras": "hireplus.setup",
};

/**
 * True when one of the grants opens this path (the longest area route
 * that starts it, as `mayOpen` finds it). Screens that check the role
 * themselves let a grant in through this: the registry has already
 * vetted the path, the screen only keeps its role-specific content.
 */
export function grantOpens(grants: readonly GrantId[], r: AreaRoute)
  : boolean {
  if (grants.length === 0) return false;
  const path = keyOf(r);
  let best: Area[] = [];
  let len = 0;
  for (const a of ALL_AREAS) {
    if (a.status !== "live" || typeof a.route === "function") continue;
    const k = keyOf(a.route);
    if (k.length < 2 || k.length > path.length || k.length < len) continue;
    if (!k.every((x, i) => path[i] === x)) continue;
    if (k.length > len) best = [];
    len = k.length;
    best.push(a);
  }
  return best.some((a) => grantsOpen(grants, a.id));
}

export const WORD: Record<SectionId, MessageKey> = {
  home: "shell.navHome", people: "shell.navPeople", time: "shell.navTime",
  pay: "shell.navPay", reports: "shell.navReports", setup: "shell.navSetup",
  requests: "shell.navRequests", me: "shell.navMe",
};

export const WORD_ICON: Record<SectionId, IconName> = {
  home: "home", people: "users", time: "calendar", pay: "wallet",
  reports: "chart", setup: "file", requests: "inbox", me: "user",
};

export function routeOf(a: Area, c: NavCtx): AreaRoute {
  return typeof a.route === "function" ? a.route(c) : a.route;
}

/** Live, allowed for the role, and its route has a view: no dead ends. */
/**
 * The Setup page's own gate, where the page refuses a seat by its
 * address (setup/access/hookGate.ts, the webhook pages). An area is
 * listed only where that gate would open the page, so no panel entry,
 * tile, link or search hit leads a seat to "does not exist". The route
 * guard (mayOpen) is not changed by this: it still judges by roleAllows.
 */
function pageGateOpen(a: Area, role: Viewer): boolean {
  if (typeof a.route === "function" || a.route.section !== "setup") {
    return true;
  }
  return hookRouteAllowed(asSeat(role).role, a.route.rest ?? []);
}

export function isReachable(a: Area, role: Viewer): boolean {
  if (a.status !== "live") return false;
  // The tenant's module flags (spec 2.7): a module that is off for this
  // tenant leaves no panel entry, search hit or bar word.
  if (!areaOn(a.id)) return false;
  if (!talentAreaOn(a.id)) return false;
  if (!hireplusAreaOn(a.id)) return false;
  if (!b6AreaOn(a.id)) return false;
  if (!perfAreaOn(a.id)) return false;
  if (!featureAreaOn(a.id)) return false;
  if (!xtraAreaOn(a.id)) return false;
  if (!finAreaOn(a.id)) return false;
  if (a.module !== undefined && !moduleOn(a.module)) return false;
  if (a.flag !== undefined && !moduleOnById(a.flag)) return false;
  if (!roleAllows(a, role)) return false;
  if (!pageGateOpen(a, role)) return false;
  const section = typeof a.route === "function" ? null : a.route.section;
  return section === null || VIEWS[section] !== undefined;
}

export function areasFor(role: Viewer, section?: SectionId): Area[] {
  return ALL_AREAS.filter((a) => isReachable(a, role) &&
    (section === undefined || a.section === section));
}

export interface PanelGroup {
  group: Group;
  areas: Area[];
}

/** A section's groups in map order, each with its reachable areas. */
export function panelOf(role: Viewer, section: SectionId)
  : PanelGroup[] {
  const areas = areasFor(role, section);
  return GROUPS.filter((g) => g.section === section)
    .map((group) => ({ group, areas: areas.filter((a) =>
      a.group === group.id) })).filter((x) => x.areas.length > 0);
}

export const WORD_ORDER: readonly SectionId[] = ["home", "people", "time",
  "pay", "reports", "setup", "requests", "me"];

/**
 * The bar words a seat sees: Home, then words with a reachable area.
 * A grant can open areas under a word the base role's bar leaves out
 * (a finance officer's Reports); those words join in the usual order.
 */
export function barFor(role: Viewer): SectionId[] {
  const seat = asSeat(role);
  // No grants: the base role's bar, in its own order.
  if (seat.grants.length === 0) {
    return BAR[seat.role].filter((s) => s === "home" ||
      areasFor(role, s).length > 0);
  }
  const words = new Set<SectionId>(seat.readOnly === true ? ["home"]
    : BAR[seat.role]);
  if (seat.grants.length > 0) {
    for (const a of areasFor(role)) words.add(a.section);
  }
  return WORD_ORDER.filter((w) => words.has(w) && (w === "home" ||
    areasFor(role, w).length > 0));
}

/** The word's own destination: its first area (map section 1). */
export function firstRoute(role: Viewer, section: SectionId, c: NavCtx)
  : AreaRoute {
  const a = areasFor(role, section)[0];
  // Setup has its own first page: every area with its state.
  if (section === "setup" && a !== undefined) return { section: "setup" };
  return a === undefined ? { section: "home" } : routeOf(a, c);
}

/** Which bar word a route belongs to, for "you are here". */
export function wordOfRoute(role: Viewer, r: AreaRoute, c: NavCtx)
  : SectionId | null {
  if (r.section === "home") return "home";
  // The area whose route is the longest prefix of the path (a form
  // under a list belongs to the list's word); else the first area in
  // the same route section.
  const path = keyOf(r);
  let hit: Area | undefined;
  let len = 0;
  for (const a of areasFor(role)) {
    const k = keyOf(routeOf(a, c));
    if (k.length <= len || k.length > path.length) continue;
    if (!k.every((x, i) => path[i] === x)) continue;
    hit = a;
    len = k.length;
  }
  hit ??= areasFor(role).find((a) => routeOf(a, c).section === r.section);
  return hit?.section ?? null;
}

/** A count to show: positive numbers only (map section 2). */
export function countOf(a: Area, c: NavCtx): number | null {
  const n = a.count?.(c) ?? null;
  return n !== null && n > 0 ? n : null;
}
