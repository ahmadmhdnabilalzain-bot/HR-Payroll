import type { Hitter } from "./api-flow";

/** The BI feed: the dataset list, then one feed as json and as csv. */
export async function biFlow(hit: Hitter, o: { owner: string; c: string })
  : Promise<void> {
  const list = await hit("listBiDatasets", o.owner, o.c);
  const items = (list.body.items ?? list.body.datasets ?? []) as
    { id: string }[];
  const first = items[0]?.id;
  if (first === undefined) return;
  await hit("getBiFeed", o.owner, o.c, { dataset: first });
  await hit("getBiFeed", o.owner, o.c, { dataset: first },
    undefined, { query: "?format=csv" });
}
