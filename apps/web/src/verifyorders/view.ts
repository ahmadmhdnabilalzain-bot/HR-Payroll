import { useDemo } from "../demo/state";
import type { DemoData } from "../demo/data/types";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../payrun/flow/view";
import { candViews, type CandView } from "../recruiting/log";
import type { StatusTone } from "../ui/templates";
import { canSee, ordersFor } from "./access";
import { daysBefore, foldOrders, NEW_JOINER_DAYS, type Stamp,
  type StatusId, type Subject } from "./model";
import type { VerifyLinkAction } from "./state";
import { sayIn, type Say } from "./words";

/** People who joined within the window, or are joining; never leavers. */
export function newJoiners(d: DemoData) {
  const from = daysBefore(d.people.asOf, NEW_JOINER_DAYS);
  return d.people.people().filter((p) => p.status !== "left" &&
    p.joinedOn >= from);
}

export const TONE: Record<StatusId, StatusTone> = { consent: "warn",
  checks: "warn", documents: "warn", requested: "neutral",
  progress: "neutral", ready: "ok", decision: "neutral", cleared: "ok",
  held: "stop" };

export function useOrders() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say: Say = sayIn(lang);
  const asOf = data.people.asOf;
  const fold = foldOrders(state.verifyLinkLog);
  const cands: CandView[] = candViews(data, state);
  const me = meOf(data, state);
  const who = (id: string): string => {
    const p = data.people.person(id);
    return p === null ? id : p.name[lang];
  };
  return {
    data, lang, say, asOf, fold, cands, me,
    role: state.role,
    visible: canSee(state.role),
    orders: ordersFor(state.role, fold),
    log: state.verifyLinkLog,
    joiners: newJoiners(data),
    stamp: (): Stamp => ({ by: me, role: state.role, on: asOf }),
    act: (a: VerifyLinkAction): void => dispatch(a),
    who,
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
    name: (s: Subject): string => {
      if (s.kind === "candidate") {
        const c = cands.find((x) => x.id === s.id);
        return c === undefined || c.name === "" ? s.id : c.name;
      }
      const p = data.people.person(s.id);
      return p === null ? s.id : p.name[lang];
    },
  };
}

export type V = ReturnType<typeof useOrders>;
