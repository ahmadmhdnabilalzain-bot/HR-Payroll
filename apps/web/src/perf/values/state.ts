// NEEDS NATIVE REVIEW: the Arabic demo values are authored by Claude.
import type { Role } from "../../demo/state";
import type { Pair } from "../switches/words";
import { DEMO_WORD } from "./words";

/** A company value: its name, what it means and the behaviours that
 * show it. Both languages for every visible text. */
export interface ValueDef {
  id: string;
  name: Pair;
  description: Pair;
  behaviours: Pair[];
}

/** One slice: the company's values and the id counter for new ones. */
export interface ValuesSlice {
  perfValues: ValueDef[];
  nextValue: number;
}

/** Only HR and the General manager may change the values; the reducer
 * ignores any other seat. `id` null adds a value. */
export type ValuesAction =
  | { type: "val-save"; id: string | null; name: Pair; description: Pair;
    behaviours: Pair[]; by: string; role: Role; at: string }
  | { type: "val-remove"; id: string; by: string; role: Role; at: string };

/** The four demo values, labelled as placeholders. */
const demo = (id: string, n: Pair, behaviours: Pair[] = []): ValueDef =>
  ({ id, name: n, description: DEMO_WORD, behaviours });

export const VALUES_INITIAL: ValuesSlice = {
  perfValues: [
    demo("val-1", { en: "Demo value one", ar: "القيمة " +
      "التجريبية الأولى" }, [
      { en: "Demo behaviour one", ar: "سلوك تجريبي أول" },
      { en: "Demo behaviour two", ar: "سلوك تجريبي ثانٍ" }]),
    demo("val-2", { en: "Demo value two", ar: "القيمة " +
      "التجريبية الثانية" }, [
      { en: "Demo behaviour three", ar: "سلوك تجريبي ثالث" }]),
    demo("val-3", { en: "Demo value three",
      ar: "القيمة التجريبية الثالثة" }),
    demo("val-4", { en: "Demo value four",
      ar: "القيمة التجريبية الرابعة" }),
  ],
  nextValue: 5,
};

/** A name needs both languages; a blank one is refused. */
export const nameBlank = (p: Pair): boolean =>
  p.en.trim() === "" || p.ar.trim() === "";

const filled = (p: Pair): boolean => p.en.trim() !== "" || p.ar.trim() !== "";
const trim = (p: Pair): Pair => ({ en: p.en.trim(), ar: p.ar.trim() });

export function reduceValues<S extends ValuesSlice>(s: S,
  a: ValuesAction): S {
  if (a.role !== "hr" && a.role !== "gm") return s;
  if (a.type === "val-save") {
    if (nameBlank(a.name)) return s;
    const body = { name: trim(a.name), description: trim(a.description),
      behaviours: a.behaviours.filter(filled).map(trim) };
    if (a.id === null) {
      const id = `val-${s.nextValue}`;
      return { ...s, nextValue: s.nextValue + 1,
        perfValues: [...s.perfValues, { id, ...body }] };
    }
    if (!s.perfValues.some((v) => v.id === a.id)) return s;
    return { ...s, perfValues: s.perfValues.map((v) =>
      v.id === a.id ? { id: v.id, ...body } : v) };
  }
  // Removing a value leaves the feedback that names it untouched: the
  // report shows the id as a removed value.
  if (!s.perfValues.some((v) => v.id === a.id)) return s;
  return { ...s, perfValues: s.perfValues.filter((v) => v.id !== a.id) };
}
