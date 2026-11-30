import type { Hitter } from "./api-flow";

/** The BI feed: the dataset list, the allow-list, one feed as json and
 * as csv. */
export async function biFlow(hit: Hitter, o: { owner: string; c: string })
  : Promise<void> {
  const list = await hit("listBiDatasets", o.owner, o.c);
  const items = (list.body.items ?? list.body.datasets ?? []) as
    { id: string }[];
  const first = items[0]?.id;
  const k = await hit("createApiKey", o.owner, o.c, {}, { name: "BI feed",
    scopes: ["bi:read"] });
  const id = { id: (k.body.key as { id: string }).id };
  await hit("getBiAllowList", o.owner, o.c, id);
  await hit("setBiAllowList", o.owner, o.c, id,
    { datasets: first === undefined ? [] : [first] });
  if (first === undefined) return;
  await hit("getBiFeed", o.owner, o.c, { dataset: first });
  await hit("getBiFeed", o.owner, o.c, { dataset: first },
    undefined, { query: "?format=csv" });
}
