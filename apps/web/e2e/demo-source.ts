import { join } from "node:path";
import { createServer } from "vite";
import type { buildDemoData as BuildData, buildDemoSource as BuildSource }
  from "../src/demo/data/adapter";

/**
 * The demo adapter, loaded the way the app loads it. Since the module
 * registry (`src/kernel/registry.ts`) reads `import.meta.glob`, which
 * only Vite understands, a spec that imports the adapter directly
 * cannot be loaded by Playwright (node): the whole run stopped with
 * "glob is not a function". This helper starts Vite in middleware mode
 * (no port), loads the adapter through it and closes it again, so a
 * spec can ask the same data the page shows. Loaded once per process.
 */
interface Adapter {
  buildDemoData: typeof BuildData;
  buildDemoSource: typeof BuildSource;
}

let loaded: Promise<Adapter> | undefined;

export function demoAdapter(): Promise<Adapter> {
  loaded ??= (async () => {
    const root = join(import.meta.dirname, "..");
    const vite = await createServer({ root, appType: "custom",
      logLevel: "silent", server: { middlewareMode: true, hmr: false,
        watch: null }, optimizeDeps: { noDiscovery: true } });
    try {
      return await vite.ssrLoadModule("/src/demo/data/adapter.ts") as
        unknown as Adapter;
    } finally {
      await vite.close();
    }
  })();
  return loaded;
}
