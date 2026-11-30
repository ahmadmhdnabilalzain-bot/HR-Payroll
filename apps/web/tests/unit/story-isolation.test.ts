import { describe, expect, it } from "vitest";
import { filesUnder, readWeb } from "../helpers/files";

/**
 * A test that mounts `DemoProvider` can write the demo story to
 * sessionStorage (demo/persist.ts) and hand it to the next test in the
 * file. Every such file must clear it: through `useFreshStory` or
 * `freshStory` (tests/helpers/story.ts), through a helper that does, or
 * by clearing sessionStorage itself.
 */
const CLEARS = new RegExp("useFreshStory|freshStory|sessionStorage\\.clear" +
  '|helpers/show"|helpers/first-paint"');

describe("story isolation between tests", () => {
  it("every test file that mounts DemoProvider starts from a clean tab",
    () => {
      const files = filesUnder("tests", [".ts", ".tsx"]);
      const mounting = files.filter((f) =>
        /<DemoProvider|DemoProvider\b[^;]*\bsource=/.test(readWeb(f)));
      expect(mounting.length).toBeGreaterThan(10);
      const loose = mounting.filter((f) => !CLEARS.test(readWeb(f)));
      expect(loose).toEqual([]);
    });
});
