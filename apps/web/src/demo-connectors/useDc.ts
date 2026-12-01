import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../signoff/helpers";
import type { Connector, MapRow } from "./connector";
import { runsOf, type DemoConnAction, type RunLog } from "./state";
import { useSay, WORDS, type Say, type WordKey } from "./words";

/** Everything a Demo connector screen reads, in one place. */
export interface DcApi {
  say: Say;
  today: string;
  me: string;
  /** HR and the General manager may run and switch a row. */
  mayAct: boolean;
  owners: Record<string, string>;
  runs(connector: string): RunLog[];
  /** Is a mapping row on? */
  rowIsOn(connector: string, row: string): boolean;
  /** The connector's name in the page's language. */
  nameOf(c: Connector): string;
  /** A mapping row's field name, ours or theirs. */
  fieldOf(c: Connector, r: MapRow, side: "from" | "to"): string;
  name(personId: string): string;
  day(iso: string): string;
  act(a: DemoConnAction): void;
  run(c: Connector): void;
  state: ReturnType<typeof useDemo>["state"];
}

export function useDc(): DcApi {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useSay();
  const today = data.payCalendar().asOf;
  const me = meOf(data, state);
  const p = data.people.personas();
  const owners = useMemo(() => ({ hr: p.hrId, gm: p.gmId,
    manager: p.managerId }), [p.hrId, p.gmId, p.managerId]);
  const mayAct = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  return {
    say, today, me, mayAct, owners, state,
    runs: (c) => runsOf(state, c),
    rowIsOn: (c, r) => state.demoConnOff[`${c}|${r}`] !== true,
    nameOf: (c) => {
      const k = `label.${c.id}`;
      return k in WORDS ? say(k as WordKey) : c.label;
    },
    fieldOf: (c, r, side) => {
      const k = `f.${c.id}.${r.id}.${side}`;
      return k in WORDS ? say(k as WordKey) : r[side];
    },
    name: (id) => data.people.person(id)?.name[lang] ?? id,
    day: (iso) => formatDate(iso, lang),
    act: (a) => dispatch(a),
    run: (c) => dispatch({ type: "dcn-run", connector: c.id,
      batch: c.fetch(today), owners, by: me, on: today }),
  };
}
