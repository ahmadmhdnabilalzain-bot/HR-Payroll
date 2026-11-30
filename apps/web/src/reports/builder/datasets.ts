import type { BuilderDataset, Viewer } from "./types";
import { BASE_DATASETS } from "./datasets/index";
import { mayUse } from "./engine";

/**
 * The report builder's dataset registry.
 *
 * HOW ANOTHER SESSION ADDS DATASETS: create a file named
 * `report-datasets.ts` in your own folder anywhere under `src`, whose
 * default export is a `BuilderDataset[]` (see ./types.ts). Give each
 * dataset a unique id, en and ar words for the dataset, its columns,
 * its source line and its explain text, and rows read from the demo's
 * own selectors (never typed-in numbers). Mark a column `pay: true`
 * when it is one person's pay: only HR and the General manager read
 * it. Any other money column is masked while amounts are hidden. This
 * file collects every such file with one glob, so nothing here is
 * edited. Two datasets with the same id throw, naming both owners.
 */

type Contributed = Readonly<Record<string, { default: BuilderDataset[] }>>;

/** Merge arrays of datasets (owner name, then its datasets). A repeated
 * id throws, naming both owners. Exported for tests. */
export function mergeDatasets(
  arrays: readonly (readonly [string, readonly BuilderDataset[]])[],
): readonly BuilderDataset[] {
  const owner = new Map<string, string>();
  const out: BuilderDataset[] = [];
  for (const [from, list] of arrays) {
    for (const d of list) {
      const first = owner.get(d.id);
      if (first !== undefined) {
        throw new Error(`Report dataset "${d.id}" is defined twice: ` +
          `by ${first} and by ${from}.`);
      }
      owner.set(d.id, from);
      out.push(d);
    }
  }
  return out;
}

const found = import.meta.glob("../../**/report-datasets.ts",
  { eager: true }) as Contributed;

export const BUILDER_DATASETS: readonly BuilderDataset[] = mergeDatasets([
  ["reports/builder/datasets", BASE_DATASETS],
  ...Object.entries(found).sort(([a], [b]) => a < b ? -1 : 1)
    .map(([path, m]) => [path, m.default] as const),
]);

export function datasetById(id: string): BuilderDataset | undefined {
  return BUILDER_DATASETS.find((d) => d.id === id);
}

/** The datasets this viewer may build over. */
export function datasetsFor(v: Viewer): readonly BuilderDataset[] {
  return BUILDER_DATASETS.filter((d) => mayUse(d, v));
}
