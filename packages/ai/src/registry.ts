import type { AiProvider, ProviderInfo } from "./types";

export interface ProviderRegistry {
  get(id: string): AiProvider | undefined;
  list(): ProviderInfo[];
}

/** Providers by id. A duplicate id is a build mistake: it throws. */
export function createRegistry(providers: readonly AiProvider[])
  : ProviderRegistry {
  const byId = new Map<string, AiProvider>();
  for (const p of providers) {
    if (byId.has(p.info.id)) {
      throw new Error(`Duplicate provider id: ${p.info.id}`);
    }
    byId.set(p.info.id, p);
  }
  return {
    get: (id) => byId.get(id),
    list: () => [...byId.values()].map((p) => ({ ...p.info })),
  };
}
