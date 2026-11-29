/**
 * Splits a seat's route list into shards, one test (and so one fresh
 * page) each, so a long walk cannot exhaust one browser tab (LEDGER
 * 24v). A shard is a section (`#/people/...`), cut in parts of at most
 * `max` routes; sections of fewer than `min` routes share one shard.
 *
 *   pnpm exec playwright test e2e/no-dead-clicks.spec.ts -g "people"
 *
 * runs one section; `--workers=1` keeps the memory use flat.
 */
export interface Shard {
  /** Names the test: the section, with `1/2` when it is cut. */
  name: string;
  paths: string[];
}

const sectionOf = (hash: string): string => {
  const s = hash.replace(/^#\//, "").split("/")[0] ?? "";
  return s === "" ? "home" : s;
};

export function shardsOf(paths: readonly string[], max = 40, min = 8):
  Shard[] {
  const by = new Map<string, string[]>();
  for (const p of paths) {
    const k = sectionOf(p);
    by.set(k, [...(by.get(k) ?? []), p]);
  }
  const out: Shard[] = [];
  let rest: { names: string[]; paths: string[] } = { names: [], paths: [] };
  const flush = (): void => {
    if (rest.paths.length > 0) {
      out.push({ name: rest.names.join("+"), paths: rest.paths });
    }
    rest = { names: [], paths: [] };
  };
  for (const [name, list] of [...by].sort((a, b) =>
    a[0].localeCompare(b[0]))) {
    if (list.length < min) {
      rest.names.push(name);
      rest.paths.push(...list);
      if (rest.paths.length >= min) flush();
      continue;
    }
    const parts = Math.ceil(list.length / max);
    const size = Math.ceil(list.length / parts);
    for (let i = 0; i < parts; i++) {
      out.push({ name: parts === 1 ? name : `${name} ${i + 1}/${parts}`,
        paths: list.slice(i * size, (i + 1) * size) });
    }
  }
  flush();
  return out;
}
