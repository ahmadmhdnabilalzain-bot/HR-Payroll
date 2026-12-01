import { useMemo } from "react";
import { cycleViews } from "../../people/appraisal/model";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { useToast } from "../../ui/Toast";
import { boxWord } from "../../review360/NineGrid";
import { gridOf } from "../../review360/ninebox";
import { nineHref } from "../../review360/store";
import { useW } from "../../review360/words";
import { maySucc, refusal, type Payload, type View } from "./model";
import { succView } from "./state";
import { useSay } from "./words";

/** Everything a succession screen reads, in one place. */
export function useSucc() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useSay();
  const toast = useToast();
  /** The succession extras switch (impact, actions, review dates...). */
  const ext = state.talentOn.succext === true;
  const view: View = useMemo(() => succView(state),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.succEvents, state.talentOn.succession, ext]);
  const me = personFor(data, state.role);
  const may = maySucc(state.role);
  const edit = may && !state.readOnly;
  const name = (id: string): string => data.employee(id).name[lang];
  const day = (iso: string): string => formatDate(iso.slice(0, 10), lang);
  const profile = (jobKey: string) => data.grades.role(jobKey);
  const holders = (jobKey: string): string[] =>
    (profile(jobKey)?.holderIds ?? []).filter((id) =>
      data.people.person(id)?.status !== "left");
  const title = (jobKey: string): string => {
    const h = profile(jobKey)?.holderIds[0];
    return h !== undefined ? data.employee(h).role[lang]
      : profile(jobKey)?.title ?? jobKey;
  };
  const dept = (jobKey: string): string => {
    const h = profile(jobKey)?.holderIds[0];
    return h !== undefined ? data.employee(h).department[lang]
      : profile(jobKey)?.departmentText ?? "";
  };
  /** The department key (the people data's id), for grouping. */
  const deptKey = (jobKey: string): string => {
    const h = profile(jobKey)?.holderIds[0];
    const p = h === undefined ? null : data.people.person(h);
    return p?.departmentId ?? profile(jobKey)?.departmentId ?? "";
  };
  const { w } = useW();
  /** The latest nine-box placement of a person, from any cycle. */
  const nine = (personId: string): { box: string; href: string } | null => {
    for (const c of [...cycleViews(data, state)].reverse()) {
      const hit = gridOf(state.r360Log, c.spec.id).placements
        .find((x) => x.personId === personId);
      if (hit !== undefined) return { box: boxWord(w, hit.pot, hit.perf),
        href: nineHref(c.spec.id) };
    }
    return null;
  };
  const ratingWord = (id: string): string => {
    const r = data.appraisal.history(id).at(-1)?.final?.rating;
    return r === undefined || r < 1 || r > 5 ? say("noRating")
      : say(`a${r}` as "a1");
  };
  const people = data.people.people().filter((p) => p.status !== "left");
  /** Takes a step; says why not when it cannot be taken. */
  const act = (p: Payload, done: string): boolean => {
    if (!edit || refusal(view, p, ext) !== null) {
      toast.show(say("refused"));
      return false;
    }
    const id = `e${state.nextSucc}`;
    dispatch({ type: "succ-do", p, stamp: { by: me, role: state.role,
      on: data.people.asOf } });
    toast.show(done, () => undo(id));
    return true;
  };
  const undo = (id: string): void => {
    dispatch({ type: "succ-undo", id, stamp: { by: me, role: state.role,
      on: data.people.asOf } });
    toast.show(say("undoneToast"));
  };
  const tell = (m: string): void => toast.show(m);
  return { data, state, lang, say, tell, view, ext, edit, may, name, day,
    profile, holders, title, dept, deptKey, nine, ratingWord, people, act,
    undo, grade: (id: string): string => data.grades.of(id)?.code ?? "" };
}

export type SuccApi = ReturnType<typeof useSucc>;
