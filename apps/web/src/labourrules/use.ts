import { fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { nextTaskId } from "../demo/tasks-state";
import { personFor } from "../demo/time-off";
import { addDaysIso } from "../desk/ctx";
import { formatDate, formatMoney } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { useMaskText } from "../ui/mask";
import { useToast } from "../ui/Toast";
import type { LrKind } from "./model";
import { useWords, type Key } from "./words";

/** What a reminder booked as a task is made of. */
export interface Booking { kind: LrKind; ref: string; title: string;
  note: string; due: string }

/** Everything a labour rules screen reads, in one place. */
export function useLr() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const toast = useToast();
  const mask = useMaskText();
  const me = meOf(data, state);
  const staff = state.role === "hr" || state.role === "gm";
  return {
    data, state, lang, say, me, staff, today: data.people.asOf,
    may: staff && !state.readOnly,
    /**
     * Book a reminder as a task for HR through the shared
     * `task-assign` (as labour/act.ts books renewals), log the link
     * and say so, with an undo that takes both off.
     */
    book(b: Booking, said: Key): void {
      const taskId = nextTaskId(state);
      const on = data.people.asOf;
      dispatch({ type: "task-assign", draft: { title: b.title,
        assigneeId: personFor(data, "hr"), assignerId: me,
        dueDate: b.due < on ? addDaysIso(on, 7) : b.due, linkedTo: null,
        createdBy: me, createdOn: on, note: b.note } });
      dispatch({ type: "lr", op: "book", kind: b.kind, ref: b.ref, taskId,
        by: me, on: stampNow(data) });
      toast.show(say(said), () => {
        dispatch({ type: "lr", op: "unbook", ref: b.ref, by: me,
          on: stampNow(data) });
        dispatch({ type: "task-unassign", id: taskId });
      });
    },
    /** Enter (or, with "", clear) the real entry date of a person. */
    setEntry(personId: string, date: string): void {
      dispatch({ type: "lr", op: "entry", personId, date, by: me,
        on: stampNow(data) });
      toast.show(say(date === "" ? "toastEntryCleared" : "toastEntry"));
    },
    /** An amount as text (masked while amounts are hidden). */
    money: (n: number | bigint): string =>
      mask(formatMoney(fils(BigInt(n)), lang)),
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
  };
}

export type LrApi = ReturnType<typeof useLr>;
