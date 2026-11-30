import { fils } from "@payroll/engine";
import type { CrmStage, CrmVocabulary } from "../api/contract";
import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate, formatMoney } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../payrun/flow/view";
import { useMaskText } from "../ui/mask";
import { crmAccess, mayManage, mayWork, seatOfState } from "./access";
import type { CrmAction } from "./actions";
import { resolveTemplate } from "./templates";
import { useWords } from "./words";
import { world } from "./world";

const PLURAL: Partial<Record<keyof CrmVocabulary, keyof CrmVocabulary>> = {
  lead: "leads", opportunity: "opportunities", quote: "quotes",
  renewal: "renewals" };

/**
 * Everything a CRM screen reads, in one place: the state, the world
 * (seed rows in front of state rows), the template in force with its
 * edits, the demo clock's day, the seat and what it may do. Screens
 * never read the clock: `today` is the demo's day (the AS_OF clock).
 */
export function useCrm() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const mask = useMaskText();
  const me = meOf(data, state);
  const seat = seatOfState(state);
  const access = crmAccess(seat);
  const w = useMemo(() => world(state.crm), [state.crm]);
  const tpl = useMemo(() => resolveTemplate(state.crm), [state.crm]);
  const today = data.payCalendar().asOf;
  return {
    data, state, dispatch, lang, say, me, seat, access, w, tpl, today,
    allowed: access !== "none", canWork: mayWork(access),
    canManage: mayManage(access),
    act: (a: CrmAction): void => dispatch(a),
    /** A person's name in the page's language. */
    who: (id: string | null): string => id === null || id === "" ? ""
      : data.people.person(id)?.name[lang] ?? say("core.who.unknown"),
    day: (iso: string | null): string => iso === null || iso === ""
      ? "" : formatDate(iso, lang),
    /** The client's own noun for a thing (the template's vocabulary). */
    word: (k: keyof CrmVocabulary, plural = false): string =>
      tpl.vocabulary[plural ? PLURAL[k] ?? k : k][lang],
    label: (x: { en: string; ar: string }): string => x[lang],
    stage: (id: string): CrmStage | undefined =>
      tpl.stages.find((x) => x.id === id),
    /** Plain text for PDFs and aria; masked while amounts are hidden. */
    money: (n: number): string => mask(formatMoney(fils(BigInt(n)), lang)),
  };
}

export type Crm = ReturnType<typeof useCrm>;
