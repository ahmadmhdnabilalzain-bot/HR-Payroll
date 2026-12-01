import { useMemo } from "react";
import { personFor } from "../../demo/time-off";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { useToast } from "../../ui/Toast";
import { canEditPlan, canSeePlan, canSign, refusal, seatMayOpen,
  undoRefusal, type Payload, type Signer, type View, type Who }
  from "./model";
import { devView } from "./state";
import { useSay, type WKey } from "./words";

/** Refusals that mean a field was left empty or wrong. */
const FIELD = new Set(["title", "measure", "date", "dates", "provider",
  "type", "note", "level", "skill"]);

/** Everything a development plan screen reads, in one place. */
export function useDev() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useSay();
  const toast = useToast();
  const view: View = useMemo(() => devView(state),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.devEvents, state.talentOn.devplan]);
  const me = state.meId ?? personFor(data, state.role);
  const day = (iso: string): string => formatDate(iso.slice(0, 10), lang);
  const name = (id: string): string => data.employee(id).name[lang];
  const roleOf = (id: string): string => data.employee(id).role[lang];
  /** The signed-in person, as they stand for this plan. */
  const whoFor = (personId: string): Who => ({ me, role: state.role,
    approverId: data.people.person(personId)?.approverId ?? null });
  const skills = data.talent.skills();
  const skillName = (id: string): string =>
    skills.find((s) => s.id === id)?.name ?? id;
  const stamp = { by: me, role: state.role, on: data.people.asOf };
  const people = data.people.people().filter((p) => p.status !== "left");
  const seatOk = seatMayOpen(state);
  const seeHere = (personId: string): boolean =>
    canSeePlan(whoFor(personId), personId);
  const editHere = (personId: string): boolean =>
    canEditPlan(whoFor(personId));
  const signHere = (personId: string, who: Signer): boolean =>
    canSign(whoFor(personId), personId, who);
  /** Takes a step; says why not when it cannot be taken. */
  const act = (p: Payload, done: string): boolean => {
    const why = refusal(view, p, whoFor(p.personId));
    if (why === "no-change") return false;
    if (why !== null) {
      toast.show(say(FIELD.has(why) ? "needFields" : "refused"));
      return false;
    }
    const id = `d${state.nextDev}`;
    dispatch({ type: "devp-do", p, stamp,
      approverId: whoFor(p.personId).approverId });
    toast.show(done, () => undo(id));
    return true;
  };
  const undo = (id: string): void => {
    const e = state.devEvents.find((x) => x.id === id);
    const pid = e?.p.personId ?? "";
    if (undoRefusal(view, state.devEvents, id, whoFor(pid)) !== null) {
      toast.show(say("refused"));
      return;
    }
    dispatch({ type: "devp-undo", id, stamp,
      approverId: whoFor(pid).approverId });
    toast.show(say("undoneToast"));
  };
  return { data, state, lang, say, toast, view, me, day, name, roleOf,
    skills, skillName, people, seatOk, seeHere, editHere, signHere, whoFor,
    act, undo, stamp, stageWord: (stage: string): string =>
      say(`st_${stage.replace(/-/g, "_")}` as WKey) };
}

export type DevApi = ReturnType<typeof useDev>;
