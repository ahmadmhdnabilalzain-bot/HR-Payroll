import type { Preloadable } from "../../src/kernel/lazy";
import { ui } from "../../src/kernel/ui";

/**
 * Loads the code of every lazy view before a test draws one. In the
 * browser the shell starts this load at idle (demo/prefetch.ts) and a
 * page waits for its own code in a Suspense boundary; in a test the
 * first import of a view's module graph can take longer than a
 * `findBy` timeout on a loaded machine. Preloading moves that cost out
 * of the wait, so the assertions below read the page as a user does
 * once its code has arrived. An eager view has no `preload` and is
 * skipped.
 */
export async function loadViews(): Promise<void> {
  const views = Object.values(ui().views()) as
    Partial<Preloadable>[];
  await Promise.all(views.map((v) => v.preload?.()));
}
