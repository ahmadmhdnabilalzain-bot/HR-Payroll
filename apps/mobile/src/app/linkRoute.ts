import { parseLink } from "../core/links";
import type { JobId } from "../core/views";
import type { Route } from "./nav";

const JOBS: ReadonlySet<string> = new Set<JobId>([
  "today", "leave", "payslips", "requests", "announcements",
  "messages", "tasks", "sign", "papers", "approvals", "away",
  "team", "waiting", "expiries",
]);

const isJob = (s: string): s is JobId => JOBS.has(s);

/** A deep link as the route to open, or null if it names nothing. */
export function routeForLink(url: string): Route | null {
  const link = parseLink(url);
  if (link === null) return null;
  if (link.screen === "settings") return { name: "settings" };
  if (link.screen === "payslips" && link.id !== null) {
    return { name: "payslip", id: link.id };
  }
  if (!isJob(link.screen)) return null;
  return link.id === null
    ? { name: "job", job: link.screen }
    : { name: "job", job: link.screen, id: link.id };
}
