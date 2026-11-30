import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate, formatMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../payrun/flow/view";
import { mayView, seatOfState, type Seat } from "./access";
import type { Why } from "./rules";
import type { AssetsAction } from "./state";
import { useWords, type Say, type WordKey } from "./words";
import { world } from "./world";

/** Everything a Fixed assets screen reads, in one place. */
export function useAssets() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say: Say = useWords();
  const me = meOf(data, state);
  const seat: Seat = seatOfState(state);
  const w = useMemo(() => world(state.assets), [state.assets]);
  const today = data.payCalendar().asOf;
  return {
    data, state, dispatch, lang, say, me, seat, w, today,
    allowed: mayView(seat),
    act: (a: AssetsAction): void => dispatch(a),
    /** A person's name in the page's language. */
    who: (id: string | null): string => id === null ? "" :
      data.people.person(id)?.name[lang] ?? say("who.team"),
    day: (iso: string | null): string => iso === null || iso === "" ? ""
      : formatDate(iso, lang),
    /** A refusal, in words. */
    why: (code: Why): string => say(`why.${code}` as WordKey),
    month: (m: string): string => formatMonth(m, lang),
  };
}

export type Assets = ReturnType<typeof useAssets>;
