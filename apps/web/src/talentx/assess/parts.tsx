import { useMemo, useState, type ReactNode } from "react";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../../ui/Button";
import { Drawer } from "../../ui/Drawer";
import { useToast } from "../../ui/Toast";
import { worldFor } from "./results";
import { hostOf, type Slot } from "./model";
import { refusal, undoProblem, type AssessOp } from "./state";
import { useSay, type Say, type WKey } from "./words";
import s from "./assess.module.css";

/** The page's handle on the store: who is acting, the folded log, and
 * `run`, which files a step and offers an undo. A refused step does
 * nothing and says so with `false`. */
export function useAssess() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const say = useSay();
  const world = useMemo(() => worldFor(state),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.assessLog, state.talentOn.assess]);
  const me = personFor(data, state.role);
  const at = data.people.asOf;
  const nameOf = (id: string): string => data.employee(id).name[lang];
  const run = (op: AssessOp, done: WKey): boolean => {
    if (state.readOnly || refusal(state, op, me, state.role) !== null) {
      return false;
    }
    const seq = state.nextAssess;
    dispatch({ type: "assess-do", op, by: me, role: state.role, at });
    toast.show(say(done), () => dispatch({ type: "assess-undo", seq,
      by: me, role: state.role, at }));
    return true;
  };
  const takeBack = (seq: number): void => {
    if (undoProblem(state, seq, me, state.role) === null) {
      dispatch({ type: "assess-undo", seq, by: me, role: state.role, at });
    }
  };
  const canUndo = (seq: number): boolean => !state.readOnly &&
    undoProblem(state, seq, me, state.role) === null;
  return { data, state, lang, say, world, me, nameOf, run, takeBack,
    canUndo };
}

/** "card-12" to 12; a seeded id has no step to take back. */
export const seqOf = (id: string): number | null => {
  const n = Number(id.split("-")[1]);
  return Number.isInteger(n) ? n : null;
};

/** The working of a figure in a drawer opened from a button. */
export function Why(p: { title: string; lede?: string; label: string;
  children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="quiet" size="s" onClick={() => setOpen(true)}>
        {p.label}</Button>
      <Drawer open={open} onClose={() => setOpen(false)} title={p.title}
        {...(p.lede === undefined ? {} : { lede: p.lede })}>
        {p.children}
      </Drawer>
    </>
  );
}

/** The client's own meeting link, always as an external link. */
export function MeetingLink(p: { slot: Slot; say: Say }) {
  if (p.slot.link === "") {
    return <p className={s.muted}>{p.say("int.nolink")}</p>;
  }
  return (
    <p className={s.text}>
      <a className={s.link} href={p.slot.link} target="_blank"
        rel="noopener noreferrer">
        {p.say("link.open")} ({hostOf(p.slot.link)})</a>
    </p>
  );
}

export function whenText(startsAt: string, lang: "en" | "ar", say: Say)
  : string {
  return say("int.when", { date: formatDate(startsAt.slice(0, 10), lang),
    time: startsAt.slice(11, 16) });
}
