import type { Role } from "../demo/state";
import { validTime } from "./dates";
import { carriesPay, isSchedulable, type Recipient, type Schedule }
  from "./model";

/**
 * Who may schedule what, and what a schedule may hold. Pure: the screen
 * hands in a context (the viewer and the directory facts it needs) and
 * gets back the first reason a step is refused, or null. The reasons are
 * shown in the form in plain words (words.ts, `why.<code>`).
 *
 * HR and the General manager make and manage every schedule. A manager
 * makes schedules only for reports they may open, only for themselves
 * and their team, and manages only their own. Others have none. A
 * report with pay figures goes only to people who may see everyone's pay
 * (HR and the General manager).
 */
export type WhyCode = "role" | "name" | "report" | "not-open" |
  "no-recipient" | "outside-team" | "pay-recipient" | "time" | "day" |
  "format" | "mine";

export interface Why { code: WhyCode; who?: string }

export interface Ctx {
  role: Role;
  readOnly: boolean;
  me: string;
  hrId: string;
  gmId: string;
  /** People a manager may name: themselves and their team. */
  team: readonly string[];
  nameOf(id: string): string;
  /** May this viewer open the report's page? */
  mayOpen(areaId: string): boolean;
}

export const maySchedule = (c: Pick<Ctx, "role" | "readOnly">): boolean =>
  !c.readOnly && (c.role === "hr" || c.role === "gm" ||
    c.role === "manager");

const office = (role: Role): boolean => role === "hr" || role === "gm";

/** May this viewer pause, resume, delete or run this schedule? */
export const mayManage = (c: Ctx, s: Pick<Schedule, "ownerId">): boolean =>
  maySchedule(c) && (office(c.role) || s.ownerId === c.me);

/** May this recipient see every person's pay? */
export function seesPay(c: Pick<Ctx, "hrId" | "gmId">, r: Recipient)
  : boolean {
  return r.kind === "person" ? r.id === c.hrId || r.id === c.gmId
    : r.role === "hr" || r.role === "gm";
}

export const recipientName = (c: Pick<Ctx, "nameOf">, r: Recipient,
  roleWord: (role: string) => string): string =>
  r.kind === "person" ? c.nameOf(r.id) : roleWord(r.role);

export interface Draft {
  name: string;
  areaId: string | null;
  recipients: readonly Recipient[];
  freq: Schedule["freq"];
  weekday: number;
  day: number;
  time: string;
  format: string;
}

/** The first reason this draft cannot be saved, or null. */
export function whyNot(c: Ctx, d: Draft, roleWord: (r: string) => string)
  : Why | null {
  if (!maySchedule(c)) return { code: "role" };
  if (d.areaId === null || !isSchedulable(d.areaId)) {
    return { code: "report" };
  }
  if (!office(c.role) && !c.mayOpen(d.areaId)) return { code: "not-open" };
  if (d.name.trim() === "") return { code: "name" };
  if (d.recipients.length === 0) return { code: "no-recipient" };
  if (!office(c.role)) {
    const out = d.recipients.find((r) => r.kind === "role" ||
      !c.team.includes(r.id));
    if (out !== undefined) return { code: "outside-team", who:
      recipientName(c, out, roleWord) };
  }
  if (carriesPay(d.areaId)) {
    const no = d.recipients.find((r) => !seesPay(c, r));
    if (no !== undefined) return { code: "pay-recipient", who:
      recipientName(c, no, roleWord) };
  }
  if (d.format !== "pdf" && d.format !== "csv") return { code: "format" };
  if (!validTime(d.time)) return { code: "time" };
  if (d.freq === "weekly" && !(d.weekday >= 0 && d.weekday <= 6)) {
    return { code: "day" };
  }
  if (d.freq === "monthly" && !(d.day >= 1 && d.day <= 28)) {
    return { code: "day" };
  }
  return null;
}

/** Why a step on an existing schedule is refused, or null. */
export const whyNotManage = (c: Ctx, s: Pick<Schedule, "ownerId">)
  : Why | null => !maySchedule(c) ? { code: "role" }
  : mayManage(c, s) ? null : { code: "mine" };
