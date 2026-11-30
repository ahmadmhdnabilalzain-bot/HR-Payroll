import { useDemo, type Role } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { grantsOpen } from "../nav/seats";
import type { Stamp } from "../setup/access/state";
import { formatDate } from "../i18n/format";
import { statusOf, type Grant, type Status } from "./model";
import { useSay, type Say } from "./words";

/** HR and the General manager, and the finance seat once its grant
 * lists the workspace. Never the IT manager, never a read-only seat. */
export const maySee = (s: { role: string; readOnly: boolean;
  seatGrants: readonly string[] }): boolean => !s.readOnly &&
  s.role !== "it" && (s.role === "hr" || s.role === "gm" ||
    grantsOpen(s.seatGrants as never, "accountant.workspace"));

const ROLE_KEY: Record<Role, MessageKey> = { hr: "shell.roleHr",
  gm: "shell.roleGm", it: "shell.roleIt", manager: "shell.roleManager",
  employee: "shell.roleEmployee" };

export interface Work {
  say: Say;
  today: string;
  date(iso: string): string;
  grant: Grant | null;
  status: Status;
  /** A stamp's person, role and day in the reader's words (a seeded
   * stamp holds an employee id, a role key and an ISO day). */
  who(by: string): string;
  roleWord(role: string): string;
  day(on: string): string;
  /** May give, extend, revoke, share, reply. */
  manage: boolean;
  /** Who is acting, and the stamp for every change. */
  name: string;
  stamp(): Stamp;
}

/** What every accountant screen reads: the clock, the window, the
 * person acting. The date is the demo's, never the machine's. */
export function useWork(): Work {
  const { data, state } = useDemo();
  const { t, lang } = useLocale();
  const say = useSay();
  const today = data.payCalendar().asOf;
  const name = data.employee(personFor(data, state.role)).name.en;
  const role = t(ROLE_KEY[state.role]);
  const date = (iso: string): string => formatDate(iso, lang);
  const isRole = (r: string): r is Role => r in ROLE_KEY;
  return { say, today, date, grant: state.acctGrant, name,
    who: (by) => /^emp-\d+$/.test(by) ? data.employee(by).name[lang] : by,
    roleWord: (r) => isRole(r) ? t(ROLE_KEY[r]) : r,
    day: (on) => /^\d{4}-\d{2}-\d{2}$/.test(on) ? date(on) : on,
    status: statusOf(state.acctGrant, state.acctRevoked, today),
    manage: maySee(state),
    stamp: () => ({ by: name, role, on: date(today) }) };
}
