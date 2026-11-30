import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../payrun/flow/view";
import { deskAccess, mayManage, mayOpen, mayWork, seatOfState }
  from "./access";
import type { DeskAction } from "./actions";
import { clockText, dayOf, nowOf } from "./clock";
import type { Kind, Ticket } from "./model";
import { clocksOf } from "./sla";
import { useWords, type WordKey } from "./words";
import { policyOf, queueOf, world } from "./world";

/**
 * Everything a helpdesk screen reads, in one place: the state, the
 * world (seed rows in front of state rows), the demo clock's minute, the
 * seat and what it may do. Screens never read the real clock: `now` is
 * the demo's own (the AS_OF day at 09:00 plus the minutes moved on).
 */
export function useDesk() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const me = meOf(data, state);
  const seat = seatOfState(state);
  const access = deskAccess(seat);
  const d = state.helpdesk;
  const w = useMemo(() => world(d), [d]);
  const asOf = data.payCalendar().asOf;
  const now = nowOf(asOf, d.clockOffset);
  const who = (id: string | null): string => id === null || id === ""
    ? "" : data.people.person(id)?.name[lang] ?? say("core.who.unknown");
  /** May this seat see this ticket? Requesters see their own staff
   * tickets; the IT manager sees staff tickets; the rest see all. */
  const sees = (t: Ticket): boolean => access === "requester"
    ? t.kind === "staff" && t.employeeId === me
    : access === "it" ? t.kind === "staff" : true;
  return {
    data, state, dispatch, lang, say, me, seat, access, w, now, asOf,
    settings: d.settings, today: dayOf(now),
    canWork: mayWork(access), canManage: mayManage(access),
    isRequester: access === "requester", sees,
    canOpen: (k: Kind): boolean => mayOpen(access, k),
    allowed: access !== "requester",
    act: (a: DeskAction): void => dispatch(a),
    who,
    day: (iso: string | null): string => iso === null || iso === ""
      ? "" : formatDate(iso, lang),
    /** "27 Oct 2026, 09:30" for a demo minute. */
    at: (m: number | null): string => m === null ? ""
      : `${formatDate(dayOf(m), lang)}, ${clockText(m)}`,
    label: (x: { en: string; ar: string }): string => x[lang],
    queueName: (id: string): string => {
      const q = queueOf(w, id);
      return q === undefined ? id : q.name[lang];
    },
    clocks: (t: Ticket) => clocksOf(t, policyOf(w, t), d.settings, now),
    policy: (t: Ticket) => policyOf(w, t),
    word: (k: WordKey, v?: Record<string, string | number>): string =>
      say(k, v),
  };
}

export type Desk = ReturnType<typeof useDesk>;
