import { beforeEach } from "vitest";

/**
 * The demo story is kept in sessionStorage (demo/persist.ts). A test
 * that told part of it must not hand it to the next test, so every test
 * starts with nothing kept.
 */
beforeEach(() => {
  try {
    sessionStorage.clear();
  } catch {
    // No storage in this environment: nothing was kept.
  }
});
