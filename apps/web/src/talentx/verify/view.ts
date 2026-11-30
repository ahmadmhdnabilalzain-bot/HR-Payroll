import { useDemo, type DemoState } from "../../demo/state";
import type { DemoData } from "../../demo/data/types";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { meOf } from "../../payrun/flow/view";
import { candViews, type CandView } from "../../recruiting/log";
import { rightsFor } from "../../recruiting/access";
import { verifyRights } from "./access";
import { FOLD0, foldEvents, liveOf, type Fold, type VerifyCase,
  type VerifyEvent, type VerifyStamp } from "./model";
import { SEED_EVENTS } from "./seed";
import type { BgCheckAction } from "./state";
import { sayIn, type Say } from "./words";

type S = Pick<DemoState, "talentOn" | "verifyLog">;

/** The cases and settings now; nothing at all while the switch is off. */
export function verifyNow(s: S): Fold {
  return s.talentOn.verify
    ? foldEvents([...SEED_EVENTS, ...s.verifyLog]).fold : FOLD0;
}

/** Live events of a case (or "settings"), seeds first. */
export const eventsOf = (s: S, caseId: string): VerifyEvent[] =>
  liveOf([...SEED_EVENTS, ...s.verifyLog]).filter((e) =>
    e.caseId === caseId);

/** The step the viewer's role may take back, or null. */
export function undoable(s: S, caseId: string, role: DemoState["role"])
  : VerifyEvent | null {
  const mine = liveOf(s.verifyLog).filter((e) => e.caseId === caseId);
  const last = mine[mine.length - 1];
  return last !== undefined && last.role === role ? last : null;
}

/** Cases waiting for the General manager's sign-off of a hold. */
export const heldWaiting = (f: Fold): VerifyCase[] => f.cases.filter((c) =>
  c.closed === null && c.decision?.verdict === "held" &&
  c.signoff === null);

export function candName(d: DemoData, s: DemoState, id: string): string {
  const c = candViews(d, s).find((x) => x.id === id);
  return c === undefined ? id : c.name === "" ? id : c.name;
}

export function useVerify() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say: Say = sayIn(lang);
  const fold = verifyNow(state);
  const cands: CandView[] = candViews(data, state);
  const me = meOf(data, state);
  const stamp = (): VerifyStamp => ({ by: me, role: state.role,
    on: data.people.asOf });
  return { data, state, lang, say, fold, cands, me, stamp,
    rights: verifyRights(state.role),
    act: (a: BgCheckAction): void => dispatch(a),
    who: (id: string): string => data.employee(id).name[lang],
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
    nameOf: (id: string): string => {
      const c = cands.find((x) => x.id === id);
      return c === undefined || c.name === "" ? id : c.name;
    },
    mine: (): CandView[] => cands.filter((c) => rightsFor(data, state, c)
      .why === "Hiring manager"),
  };
}
export type V = ReturnType<typeof useVerify>;
