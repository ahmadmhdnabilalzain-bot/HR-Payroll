import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { requestRows, visibleIds } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { buildView } from "../shifts/model";
import { maySchedule, mayOpenBrief, mayRead, seesAll } from "./access";
import type { Facts } from "./availability";
import { useWords } from "./words";

/** Everything a meetings screen reads, in one place. */
export function useMeetings() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const me = meOf(data, state);
  const facts = useMemo((): Facts => {
    const view = buildView(data, state.shifts);
    const hours = new Map(data.shifts.shifts.map((x) => [x.id, x.parts]));
    const leave = requestRows(data, state).filter((r) =>
      r.state === "booked" || r.state === "waiting");
    return {
      meetings: state.meetings.items,
      canSee: (m) => mayRead(state, me, m),
      holiday: (day) => data.people.holidayOn(day),
      onLeave: (id, day) => leave.some((r) => r.employeeId === id &&
        r.startDate <= day && day <= r.endDate),
      roster: (id, day) => {
        const c = view.rows.find((r) => r.employeeId === id)?.cells
          .find((x) => x.date === day);
        if (c === undefined) return null;
        return { parts: c.kind === "shift" && c.shiftId !== null
          ? hours.get(c.shiftId) ?? [] : [] };
      },
    };
  }, [data, state, me]);
  return {
    data, state, dispatch, lang, say, me, facts,
    all: seesAll(state),
    may: maySchedule(state),
    mayBrief: (id: string): boolean => mayOpenBrief(data, state, id),
    stamp: (): string => stampNow(data),
    /** A person's name in the page's language. */
    person: (id: string): string => data.people.person(id)?.name[lang] ??
      data.employee(id).name[lang],
    /** The people the viewer may invite (not themself). An employee sees
     * only themself in People, so the directory is offered instead. */
    pickable: (): { id: string; name: string }[] => {
      const ids = state.role === "employee"
        ? data.people.people().map((p) => p.id) : visibleIds(data, state);
      return ids.filter((id) => id !== me).map((id) => ({ id,
        name: data.employee(id).name[lang] }));
    },
    today: data.people.asOf,
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
  };
}

export type Mt = ReturnType<typeof useMeetings>;
