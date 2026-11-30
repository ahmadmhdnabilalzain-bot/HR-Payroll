import { beforeEach } from "vitest";
import { restartPersistence } from "../../src/demo/persist";

/**
 * The demo story is kept in sessionStorage (demo/persist.ts) 300 ms
 * after a change, with module-level state. A test that mounts
 * `DemoProvider` and stays mounted that long would hand its story to the
 * next test in the file. Call `useFreshStory()` once at the top of such
 * a test file: every test then starts from a clean tab.
 */
export function freshStory(): void {
  try { sessionStorage.clear(); } catch { /* storage not available */ }
  restartPersistence();
}

export function useFreshStory(): void {
  beforeEach(freshStory);
}
