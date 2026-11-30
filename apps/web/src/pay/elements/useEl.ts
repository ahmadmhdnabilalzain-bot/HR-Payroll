import { useDemo } from "../../demo/state";
import { formatDate, formatMonth } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { meOf, stampNow } from "../../payrun/flow/view";
import { mayEdit, type ElAction } from "./state";
import { useSay } from "./words";

/** Everything a pay elements screen reads, in one place. */
export function useEl() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useSay();
  return {
    data, state, lang, say,
    me: meOf(data, state),
    allowed: !state.readOnly && (state.role === "hr" || state.role === "gm"),
    canEdit: mayEdit(state),
    act: (a: ElAction): void => dispatch(a),
    stamp: (): string => stampNow(data),
    name: (id: string): string => data.employee(id).name[lang],
    who: (id: string): string => id === "" ? say("list.sample")
      : data.employee(id).name[lang],
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
    month: (ym: string): string => formatMonth(ym, lang),
  };
}

export type El = ReturnType<typeof useEl>;
