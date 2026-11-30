import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { canImport, canSee } from "./access";
import type { BenchmarksAction } from "./state";
import { useWords } from "./words";

/** Everything a pay-benchmarks screen reads, in one place. */
export function useBenchmarks() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const viewer = { role: state.role, readOnly: state.readOnly };
  const seed = data.workforce.seed;
  const grades = useMemo(() => seed.grades.map((g) => g.grade),
    [seed.grades]);
  return {
    data, state, say, lang, seed, grades, bm: state.benchmarks,
    bands: state.benchmarks.bands,
    sees: canSee(viewer), imports: canImport(viewer),
    me: meOf(data, state),
    stamp: (): string => stampNow(data),
    act: (a: BenchmarksAction): void => dispatch(a),
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
  };
}

export type BmApi = ReturnType<typeof useBenchmarks>;
