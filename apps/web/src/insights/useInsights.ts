import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../payrun/flow/view";
import { loadSocial, loadWebsite, type Loaded } from "./data";
import { can, type Cap } from "./seats";
import { SEED_BY } from "./seed-const";
import type { InsDraft, SocRow, WebRow } from "./model";
import { whyNot, type Why } from "./model";
import { useSay, type Say } from "./words";

export interface InsightsApi {
  web: Loaded<WebRow> | null;
  soc: Loaded<SocRow> | null;
  /** May this seat import (and is not read-only). */
  canAct: boolean;
  /** One permission of the per-seat matrix (seats.ts). */
  can(cap: Cap): boolean;
  say: Say;
  /** The demo day (AS_OF); never the real clock. */
  today: string;
  lang: "en" | "ar";
  /** Why a step would be refused, or null. */
  check(e: InsDraft): Why | null;
  /** Adds one step to the log (who and when are filled in). Returns the
   * reason when it is refused; nothing is written then. */
  add(e: InsDraft): Why | null;
  log: ReturnType<typeof useDemo>["state"]["insLog"];
  /** Who did a step, by name, in the reader's language. */
  who(id: string): string;
}

/** The insights for the signed-in person. */
export function useInsights(): InsightsApi {
  const { data: d, state: s, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useSay();
  const me = meOf(d, s);
  const today = d.payCalendar().asOf;
  const web = useMemo(() => loadWebsite(s.insLog), [s.insLog]);
  const soc = useMemo(() => loadSocial(s.insLog), [s.insLog]);
  const check = (e: InsDraft): Why | null => can(s, e.kind === "report"
    ? "report" : "import") ? whyNot(s.insLog, e) : "INS_NO_DATA";
  return { web, soc, canAct: can(s, "import"), can: (c) => can(s, c),
    say, today, lang, check, log: s.insLog,
    add: (e) => {
      const why = check(e);
      if (why !== null) return why;
      dispatch({ type: "insights-log", event: { ...e, by: me,
        on: today } });
      return null;
    },
    who: (id) => id === SEED_BY ? say("i.seedBy")
      : d.employee(id).name[lang] };
}
