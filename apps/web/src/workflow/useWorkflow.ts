import { fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate, formatMoney } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useMaskText } from "../ui/mask";
import type { Words } from "./describe";
import type { WorkflowAction } from "./state";
import { useWords } from "./words";

/** Everything a workflow screen reads, in one place. */
export function useWorkflow() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const mask = useMaskText();
  const person = (id: string): string =>
    data.people.person(id)?.name[lang] ?? id;
  const departments = data.people.departments();
  const words: Words = { say, person,
    money: (f) => mask(formatMoney(fils(BigInt(f)), lang)),
    department: (id) => departments.find((x) => x.id === id)
      ?.name[lang] ?? id };
  return {
    data, state, lang, say, words, departments,
    people: data.employees().map((e) => ({ id: e.id, name: e.name[lang] })),
    me: personFor(data, state.role),
    today: data.signing.asOf,
    act: (a: WorkflowAction): void => dispatch(a),
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
    may: state.role === "hr" || state.role === "gm",
  };
}

export type WorkflowApi = ReturnType<typeof useWorkflow>;
