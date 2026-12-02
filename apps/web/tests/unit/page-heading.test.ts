import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pageLabel } from "../../src/nav/IndexSheet";
import { onPageHeading } from "../../src/shell/pageHeading";

/**
 * The tab strip and the Recent list name a page by its heading. A page
 * whose screen is still loading (a lazy chunk behind a skeleton) has no
 * heading yet: the label must then be empty, never the route key, or the
 * key shows as a tab title until the next navigation (the golden walk
 * caught `setup/rule-change` this way under a slow CPU).
 */
const RULE_KEY = "setup/rule-change";

const setScreen = (html: string): void => {
  document.body.innerHTML = html;
};

describe("the heading that names a page", () => {
  beforeEach(() => {
    location.hash = "#/setup/rule-change";
  });
  afterEach(() => {
    setScreen("");
    location.hash = "";
    vi.useRealTimers();
  });

  it("is the heading of the page on screen", () => {
    setScreen("<main><h1> Rule change preview </h1></main>");
    expect(pageLabel()).toBe("Rule change preview");
  });

  it("is empty while the screen is still loading, never the route key",
    () => {
      setScreen("<main><div>Loading</div></main>");
      expect(pageLabel()).toBe("");
      expect(pageLabel()).not.toBe(RULE_KEY);
    });

  it("is empty when there is no main element at all", () => {
    setScreen("<div><h1>Not in main</h1></div>");
    expect(pageLabel()).toBe("");
  });
});

describe("onPageHeading", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    location.hash = "#/setup/rule-change";
  });
  afterEach(() => {
    setScreen("");
    location.hash = "";
    vi.useRealTimers();
  });

  it("waits for the heading and never reports the route key", () => {
    setScreen("<main><div>Loading</div></main>");
    const seen: string[] = [];
    onPageHeading((label) => seen.push(label),
      { first: 300, every: 100, tries: 20 });
    vi.advanceTimersByTime(1000);
    expect(seen).toEqual([]);
    setScreen("<main><h1>Rule change preview</h1></main>");
    vi.advanceTimersByTime(100);
    expect(seen).toEqual(["Rule change preview"]);
  });

  it("reports the heading at the first look when it is already there",
    () => {
      setScreen("<main><h1>Rule change preview</h1></main>");
      const seen: string[] = [];
      onPageHeading((label) => seen.push(label),
        { first: 300, every: 100, tries: 20 });
      vi.advanceTimersByTime(300);
      expect(seen).toEqual(["Rule change preview"]);
    });

  it("gives up without a label when no heading comes, and says nothing",
    () => {
      setScreen("<main><div>Loading</div></main>");
      const seen: string[] = [];
      onPageHeading((label) => seen.push(label),
        { first: 300, every: 100, tries: 3 });
      vi.advanceTimersByTime(10_000);
      expect(seen).toEqual([]);
      expect(vi.getTimerCount()).toBe(0);
    });

  it("stops when cancelled", () => {
    setScreen("<main><h1>Rule change preview</h1></main>");
    const seen: string[] = [];
    const cancel = onPageHeading((label) => seen.push(label),
      { first: 300, every: 100, tries: 20 });
    cancel();
    vi.advanceTimersByTime(10_000);
    expect(seen).toEqual([]);
  });
});
