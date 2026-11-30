import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import type { DemoPerson } from "./people";
import { say } from "./strings";

/** The people of the company file, as the import reads them. */
export function useDemoPeople(): DemoPerson[] {
  const { data } = useDemo();
  return useMemo(() => data.people.people().map((p) => ({ id: p.id,
    number: p.number, nameEn: p.name.en, nameAr: p.name.ar,
    joinedOn: p.joinedOn, department: p.department.en,
    jobTitle: p.role.en })), [data]);
}

/** Who is acting: the person's id for the audit and the batch. */
export function useActor(): { by: string; role: "hr" | "gm" | "other";
  today: string; readOnly: boolean } {
  const { data, state } = useDemo();
  return { by: personFor(data, state.role), today: data.people.asOf,
    readOnly: state.readOnly === true,
    role: state.role === "hr" || state.role === "gm" ? state.role
      : "other" };
}

export function useSay(): (k: Parameters<typeof say>[1],
  v?: Record<string, string | number>) => string {
  const { lang } = useLocale();
  return (k, v) => say(lang, k, v);
}
