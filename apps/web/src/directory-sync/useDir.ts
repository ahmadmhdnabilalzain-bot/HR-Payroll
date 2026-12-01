import type { DirDraft } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { type MessageKey, type Vars } from "../i18n/t";
import { meOf, stampNow } from "../signoff/helpers";
import {
  dirNow,
  openRunOf,
  runsOf,
  type DirStep,
} from "./model";
import { canEdit, canSignOff, whyNot, type DirWhy } from "./rules";

/** Everything a directory-sync screen reads, in one place. */
export function useDir() {
  const { data, state, dispatch } = useDemo();
  const { t, lang } = useLocale();
  const me = meOf(data, state);
  const role = state.role;
  const readOnly = state.readOnly;
  const on = state.featureOn["directory-sync"];
  const now = dirNow(data, state.dirLog, on);
  /** A step as a screen makes it: refused steps return the reason and
   * write nothing; an allowed step is logged with who and when. */
  const step = (s: DirStep): DirWhy | null => {
    const draft = { ...s, by: me, role, at: stampNow(data) } as DirDraft;
    const why = whyNot(state.dirLog, draft, on);
    if (why === null) dispatch({ type: "dir-log", event: draft, on });
    return why;
  };
  return {
    data, state, lang, me, role, now,
    runs: runsOf(state.dirLog),
    open: openRunOf(state.dirLog),
    /** HR and the General manager: may edit (never on read only). */
    edit: canEdit(role) && !readOnly,
    /** IT: may sign off, decline and apply. */
    it: canSignOff(role) && !readOnly,
    /** Who may open the pages at all. */
    see: canEdit(role) || canSignOff(role),
    step,
    /** A word by key (the key is a catalogue key, checked by its tests). */
    tk: (key: string, vars?: Vars): string =>
      t(key as MessageKey, vars),
    name: (id: string): string => data.employee(id).name[lang],
    day: (iso: string): string => iso.slice(0, 10),
    time: (iso: string): string => iso.slice(11, 16),
  };
}

export type DirUse = ReturnType<typeof useDir>;
