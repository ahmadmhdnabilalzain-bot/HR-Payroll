import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { seatOfSession } from "../payrun/flow/model";
import { meOf, stampNow } from "../payrun/flow/view";
import type { Ctx } from "./explain-vat";
import type { TaxAction } from "./state";
import { useWords } from "./words";

/** Who may open the tax returns: HR, the General manager and the
 * Finance officer seat; never the IT manager (no money) and not a
 * read-only board. */
export function mayOpenTax(s: { role: string; readOnly: boolean;
  seatGrants: readonly string[] }): boolean {
  return !s.readOnly && s.role !== "it" && seatOfSession(s) !== null;
}

type Bare<A> = A extends unknown ? Omit<A, "asOf" | "by" | "on"> : never;

/** Everything a tax return screen reads, in one place. */
export function useTax() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const asOf = data.payCalendar().asOf;
  const me = meOf(data, state);
  const seat = seatOfSession(state);
  const who = (id: string): string => data.employee(id).name[lang];
  const day = (iso: string): string => formatDate(iso.slice(0, 10), lang);
  const ctx = (period: string): Ctx => ({ say, lang, who, day, period });
  return {
    data, state, lang, say, asOf, me, seat, who, day, ctx,
    open: mayOpenTax(state),
    /** HR or the Finance officer: the seats that prepare a return. */
    work: seat === "hr" || seat === "finance",
    act: (a: Bare<TaxAction>): void => dispatch({ ...a, asOf, by: me,
      on: stampNow(data) } as TaxAction),
    role: (id: string): string => data.employee(id).role[lang],
  };
}

export type Tax = ReturnType<typeof useTax>;
