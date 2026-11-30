import {
  isEnded,
  whyNotInput,
  type ElInput,
  type ElSlice,
  type PayElementRec,
} from "./model";

/**
 * The reducer for pay elements. Only HR (not read-only) creates,
 * changes or ends an element and saves the switches. A refused action
 * returns the state as it was, so no audit line is written for it.
 * Ending keeps the record (it is never deleted): the element stops
 * after its last month.
 */
export type ElAction =
  | { type: "pel-create"; input: ElInput; by: string; on: string }
  | { type: "pel-change"; id: string; input: ElInput; by: string;
    on: string }
  | { type: "pel-end"; id: string; month: string; by: string; on: string }
  | { type: "pel-setting"; useInNextRun: boolean; showContrib: boolean;
    by: string; on: string };

export const EL_ACTIONS = ["pel-create", "pel-change", "pel-end",
  "pel-setting"] as const;

type Host = ElSlice & { role: string; readOnly: boolean };

export const mayEdit = (s: { role: string; readOnly: boolean }): boolean =>
  s.role === "hr" && !s.readOnly;

const tidy = (i: ElInput): ElInput => ({ ...i, label: i.label.trim(),
  unit: i.unit.trim(), parts: i.parts.map((p) => ({ ...p })) });

const put = <S extends Host>(s: S, items: PayElementRec[],
  seq = s.payElements.seq): S =>
  ({ ...s, payElements: { ...s.payElements, items, seq } });

export const nextElId = (seq: number): string =>
  `PE-${String(seq).padStart(4, "0")}`;

export function reduceElements<S extends Host>(s: S, a: ElAction): S {
  if (!mayEdit(s)) return s;
  const { items, seq } = s.payElements;
  switch (a.type) {
    case "pel-create": {
      const input = tidy(a.input);
      if (whyNotInput(input) !== null) return s;
      return put(s, [...items, { ...input, id: nextElId(seq),
        created: { by: a.by, on: a.on }, changes: [], ended: null }],
      seq + 1);
    }
    case "pel-change": {
      const input = tidy(a.input);
      const mine = items.find((x) => x.id === a.id);
      if (mine === undefined || isEnded(mine) ||
        whyNotInput(input) !== null) return s;
      return put(s, items.map((x) => x.id === a.id ? { ...x, ...input,
        changes: [...x.changes, { by: a.by, on: a.on }] } : x));
    }
    case "pel-end": {
      const mine = items.find((x) => x.id === a.id);
      if (mine === undefined || isEnded(mine) ||
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(a.month) || a.month < mine.start) {
        return s;
      }
      return put(s, items.map((x) => x.id === a.id ? { ...x,
        end: x.end !== null && x.end < a.month ? x.end : a.month,
        ended: { by: a.by, on: a.on, month: a.month } } : x));
    }
    case "pel-setting": {
      const list = s.payElements.settings;
      return { ...s, payElements: { ...s.payElements, settings: [...list,
        { version: list.length + 1, by: a.by, on: a.on,
          useInNextRun: a.useInNextRun, showContrib: a.showContrib }] } };
    }
  }
}
