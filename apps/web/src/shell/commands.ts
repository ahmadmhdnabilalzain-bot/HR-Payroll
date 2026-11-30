import { personaOf } from "../demo/sign-in";
import type { DemoData } from "../demo/data/types";
import { decisionsFor } from "../demo/approvals";
import { openIssues, personOf } from "../demo/derive";
import type { Fils } from "@payroll/engine";
import { hrefOf, navigate } from "../demo/route";
import type { Action, DemoState, Role } from "../demo/state";
import type { AreaRoute } from "../nav/types";
import { canSeePay, visibleIds } from "../demo/time-off";
import type { RunApproval } from "../demo/actions";
import type { MessageKey } from "../i18n/t";
import type { T } from "../i18n/t";
import type { Lang } from "../i18n/types";
import type { IconName } from "../ui/Icon";
import { sessionRecords } from "./records";
import { WELCOME_HASH } from "../welcome/route";
import { bizOfId } from "../nav/biz";
import { uxShellCommands } from "../ux/shell/commands";

export type Group = "go" | "actions" | "people" | "answer" | "recent";

/** One palette entry: only things that work in this build. */
export interface Command {
  id: string;
  group: Group;
  label: string;
  hint: string;
  icon: IconName;
  /** Extra words that should match (both languages). */
  keywords: string;
  /** What it will do, shown under the list while it is highlighted. */
  detail?: string;
  /** The page it opens, when it only opens one: "In a new tab" needs it. */
  href?: string;
  /** An answer's figure, in fils (shown masked when amounts are hidden). */
  figure?: Fils;
  /** Where an answer comes from, for its preview. */
  source?: string;
  run(): void;
}

export interface Env {
  data: DemoData;
  state: DemoState;
  dispatch(a: Action): void;
  t: T;
  lang: Lang;
  toggleTheme(): void;
  toggleLang(): void;
  switchRole(role: Role): void;
  /** Every reachable area of the registry, for "go to". */
  areas: { id: string; label: string; hint: string; icon: IconName;
    keywords: string; route: AreaRoute }[];
  /** True when the People view exists (profiles are searchable). */
  peopleShown: boolean;
  payRunShown: boolean;
  timeOffShown: boolean;
  /** The shared pay run approval (the same one Home and Pay run use). */
  run: RunApproval;
  /** "October", for "Approve October pay". */
  month: string;
}

function focusApproval(id: string): void {
  const el = document.getElementById(`approval-${id}`);
  el?.scrollIntoView({ block: "center", behavior: "smooth" });
  el?.querySelector<HTMLButtonElement>("button:last-child")
    ?.focus({ preventScroll: true });
}

const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];
const ROLE_KEY: Record<Role, MessageKey> = { hr: "shell.roleHr",
  gm: "shell.roleGm", it: "shell.roleIt", manager: "shell.roleManager",
  employee: "shell.roleEmployee" };

/** Commands that touch Home's rows go to Home first. */
function onHome(e: Env, then: () => void): void {
  if (location.hash.replace(/^#\/?/, "").split("/")[0] === "" ||
    location.hash.startsWith("#/home")) {
    then();
    return;
  }
  navigate("home");
  setTimeout(then, 120);
}

/**
 * The three things people come to do, first under "Do": sign off the
 * month's pay (the shared run approval, only for the one who decides),
 * enter the missing bank details, and open one's own payslip.
 */
function doFirst(e: Env, company: boolean): Command[] {
  const list: Command[] = [];
  if (e.run.canDecide) {
    list.push({ id: "approve-run", group: "actions",
      label: e.t("shell.actApprove", { month: e.month }), hint: "",
      icon: "check", keywords: "approve pay run sign off",
      run: () => e.run.decide("approve") });
  }
  const iban = !company ? [] : openIssues(e.data, e.state)
    .filter((i) => i.fixKind === "enter-iban");
  const first = iban[0];
  if (first !== undefined) {
    list.push({ id: "bank", group: "actions", label: e.t("shell.actBank"),
      hint: e.t("shell.actBankHint", { count: iban.length }),
      icon: "alert", keywords: "iban bank account details held",
      run: () => onHome(e, () =>
        e.dispatch({ type: "focus-issue", id: first.id })) });
  }
  const me = personOf(e.data, e.state.role);
  if (e.peopleShown && e.data.people.payslip(me) !== null) {
    list.push({ id: "my-payslip", group: "actions",
      label: e.t("shell.actMyPayslip"), hint: e.month, icon: "file",
      keywords: "my payslip pay salary", run: () =>
        navigate("people", me, "payslip") });
  }
  return list;
}

function actions(e: Env): Command[] {
  const company = e.state.role === "hr" || e.state.role === "gm";
  const list: Command[] = e.areas.map((a) => ({ id: `go:${a.id}`,
    group: "go", label: a.label, hint: a.hint, icon: a.icon,
    keywords: `go open ${a.keywords}`,
    href: hrefOf(a.route.section, ...(a.route.rest ?? [])),
    run: () => navigate(a.route.section, ...(a.route.rest ?? [])) }));
  list.push(
    { id: "theme", group: "actions", label: e.t("shell.actTheme"),
      hint: "", icon: "moon", keywords: "dark light theme mode",
      run: e.toggleTheme },
    { id: "amounts", group: "actions", label: e.t("shell.actHide"),
      hint: "", icon: "eyeOff", keywords: "salary mask privacy amounts",
      run: () => e.dispatch({ type: "toggle-amounts" }) },
    ...ROLES.filter((r) => r !== e.state.role).map((r): Command => ({
      id: `role:${r}`, group: "actions",
      label: e.t("shell.actRole", { role: e.t(ROLE_KEY[r]),
        name: e.data.employee(personaOf(e.data, r)).name[e.lang] }),
      hint: "", icon: "user",
      keywords: "demo switch person role sign in view as",
      run: () => e.switchRole(r) })));
  if (e.timeOffShown && !company) {
    list.push({ id: "request-leave", group: "actions",
      label: e.t("shell.actRequestLeave"), hint: "", icon: "calendar",
      keywords: "leave holiday vacation request time off",
      run: () => navigate("time-off") });
  }
  if (company) {
    list.push({ id: "sources", group: "actions",
      label: e.t("shell.actSources"), hint: "", icon: "info",
      keywords: "source rules basis why", run: () => onHome(e, () => {
        e.dispatch({ type: "sources", open: true });
        document.getElementById("run-title")
          ?.scrollIntoView({ block: "start", behavior: "smooth" });
      }) });
  }
  if (company) {
    list.push({ id: "replay", group: "actions",
      label: e.t("shell.actReplay"), hint: "", icon: "arrowEnd",
      keywords: "opening welcome intro story replay",
      run: () => { location.hash = WELCOME_HASH; } });
  }
  list.push({ id: "lang", group: "actions", label: e.t("shell.actLang"),
    hint: "", icon: "chevronEnd", keywords: "arabic english language",
    run: e.toggleLang });
  return [...doFirst(e, company), ...list];
}

function people(e: Env): Command[] {
  const company = e.state.role === "hr" || e.state.role === "gm";
  const fromIssues = !company ? [] : openIssues(e.data, e.state)
    .filter((i) => i.employeeId !== null).map((i): Command => {
      const who = e.data.employee(i.employeeId ?? "");
      return { id: `issue:${i.id}`, group: "people", icon: "alert",
        label: i.fixKind === "enter-iban"
          ? e.t("shell.actIban", { name: who.name[e.lang] })
          : e.t("shell.actIssue", { name: who.name[e.lang] }),
        hint: i.title[e.lang],
        keywords: `${who.name.en} ${who.name.ar} ${i.title.en} ` +
          i.reason.en,
        run: () => onHome(e, () =>
          e.dispatch({ type: "focus-issue", id: i.id })) };
    });
  const fromApprovals = !company ? [] : decisionsFor(e.data, e.state)
    .map((a): Command => {
      const who = e.data.employee(a.employeeId ?? a.makerId);
      return { id: `approval:${a.id}`, group: "people", icon: "check",
        label: e.t("shell.actApproval", { title: a.title[e.lang] }),
        hint: who.name[e.lang],
        keywords: `${who.name.en} ${who.name.ar} ${a.title.en} approve`,
        run: () => onHome(e, () => focusApproval(a.id)) };
    });
  const profiles = !e.peopleShown ? [] : visibleIds(e.data, e.state)
    .flatMap((id): Command[] => {
      const x = e.data.people.person(id);
      return x === null ? [] : [{ id: `person:${id}`, group: "people",
        icon: "user", label: x.name[e.lang], hint: x.role[e.lang],
        keywords: `${x.name.en} ${x.name.ar} ${x.department.en} ` +
          `${x.number} profile`, href: hrefOf("people", id),
        run: () => navigate("people", id) }];
    });
  const payslips = !e.peopleShown ? [] : visibleIds(e.data, e.state)
    .filter((id) => canSeePay(e.data, e.state, id) &&
      e.data.people.payslip(id) !== null).flatMap((id): Command[] => {
      const x = e.data.people.person(id);
      return x === null ? [] : [{ id: `payslip:${id}`, group: "people",
        icon: "file", label: e.t("shell.actPayslip", { name: x.name[e.lang] }),
        hint: x.role[e.lang], keywords: `${x.name.en} ${x.name.ar} payslip ` +
          "pay salary", href: hrefOf("people", id, "payslip"),
        run: () => navigate("people", id, "payslip") }];
    });
  // "Message <name>": anyone employed but the viewer (chat is not pay,
  // so the IT manager can write to anyone too).
  const me = personOf(e.data, e.state.role);
  const messages = e.data.people.people().filter((x) => x.id !== me &&
    x.status !== "left").map((x): Command => ({ id: `message:${x.id}`,
    group: "people", icon: "chat", label: `Message ${x.name.en}`,
    hint: x.role[e.lang], keywords: `${x.name.en} ${x.name.ar} chat ` +
      "write talk message", run: () => navigate("messages", "to", x.id) }));
  return [...fromIssues, ...fromApprovals, ...profiles, ...payslips,
    ...messages];
}

/** Do, then people with open items, then the pages to go to. */
export const GROUP_ORDER: Group[] = ["actions", "people", "go"];

export function commands(e: Env): Command[] {
  // Things made in this session, so a client can find what they sent.
  const made = sessionRecords(e.data, e.state).map((r): Command => ({
    id: r.id, group: "go", label: r.label, hint: r.hint, icon: "file",
    keywords: r.keywords, href: r.href,
    run: () => { location.hash = r.href; } }));
  const all = [...actions(e), ...uxShellCommands(e), ...people(e),
    ...made];
  return GROUP_ORDER.flatMap((g) => all.filter((c) => c.group === g));
}

/** Every word of the query must appear in the label, hint or keywords. */
export function matches(c: Command, query: string): boolean {
  const hay = `${c.label} ${c.hint} ${c.keywords}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean)
    .every((w) => hay.includes(w));
}

const fold = (x: string): string => x.toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/**
 * How a page's title fits the whole phrase typed (not word by word):
 * the title IS the phrase (100), starts with it (60: "bank
 * reconciliation" for "Bank reconciliation statement"), ends with it
 * (30), or one word at either end (40) or holds it (20). Only the
 * "go" rows count: an action's label is a sentence, not a page name.
 */
export function phraseTier(c: Command, query: string): number {
  const q = fold(query);
  if (q === "" || c.group !== "go") return 0;
  const l = fold(c.label);
  if (l === q) return 100;
  // One word is as good at either end ("pipeline": Sales pipeline and
  // Pipeline board tie, and the business page wins the tie).
  const one = !q.includes(" ");
  if (l.startsWith(`${q} `)) return one ? 40 : 60;
  if (l.endsWith(` ${q}`)) return one ? 40 : 30;
  return l.includes(` ${q} `) ? 20 : 0;
}

/**
 * How well a command fits a query: a word in the label beats a word
 * only in the keywords, and a label that starts with it beats both
 * ("bonus" puts Bonus runs above Extra pay run). A page titled as the
 * whole phrase beats all of those ("trial balance" opens Trial
 * balance, "vat return" opens VAT return).
 */
export function score(c: Command, query: string): number {
  const label = c.label.toLowerCase();
  return phraseTier(c, query) + query.toLowerCase().split(/\s+/)
    .filter(Boolean).reduce(
      (sum, w) => sum + (label.startsWith(w) ? 4
        : label.split(/\s+/).some((x) => x.startsWith(w)) ? 3
          : label.includes(w) ? 2 : 0), 0);
}

/** True when the words are a page's title (or start or end it): the
 * pages then come before any answer, so Return opens that page. */
export function namesPage(all: readonly Command[], query: string): boolean {
  return all.some((c) => phraseTier(c, query) >= 30 && matches(c, query));
}

/** On a tie of title fit, the business pages (nav/biz.ts) come first:
 * "pipeline" is the Sales pipeline before the Hiring pipeline. */
const bizFirst = (c: Command): number =>
  c.id.startsWith("go:") && bizOfId(c.id.slice(3)) !== null ? 0 : 1;

/** The matches, best first inside each group; ties keep their order. */
export function ranked(all: Command[], query: string): Command[] {
  const hits = all.filter((c) => matches(c, query));
  if (query.trim() === "") return hits;
  return GROUP_ORDER.flatMap((g) => hits.filter((c) => c.group === g)
    .map((c, i) => ({ c, i, v: score(c, query),
      tier: phraseTier(c, query) }))
    .sort((a, b) => b.tier - a.tier ||
      (a.tier > 0 ? bizFirst(a.c) - bizFirst(b.c) : 0) ||
      b.v - a.v || a.i - b.i).map((x) => x.c));
}
