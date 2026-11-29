import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  densityKey,
  gridPitch,
  other,
  readDensity,
  rowPitch,
  writeDensity,
  type Store,
} from "../../src/prefs/density";

const memory = (): Store & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v) };
};

const broken: Store = {
  getItem: () => { throw new Error("blocked"); },
  setItem: () => { throw new Error("blocked"); },
};

describe("density preference", () => {
  it("is kept per signed-in person", () => {
    const s = memory();
    writeDensity(densityKey("hr", null), "compact", s);
    expect(readDensity(densityKey("hr", null), s)).toBe("compact");
    expect(readDensity(densityKey("gm", null), s)).toBe("comfortable");
    expect(readDensity(densityKey("employee", "emp-004"), s))
      .toBe("comfortable");
  });

  it("falls back to comfortable on junk, missing or blocked storage", () => {
    const s = memory();
    s.data.set("k", "tiny");
    expect(readDensity("k", s)).toBe("comfortable");
    expect(readDensity("missing", s)).toBe("comfortable");
    expect(readDensity("k", broken)).toBe("comfortable");
    expect(readDensity("k", null)).toBe("comfortable");
  });

  it("says whether a write was kept and never throws", () => {
    expect(writeDensity("k", "compact", memory())).toBe(true);
    expect(writeDensity("k", "compact", broken)).toBe(false);
    expect(writeDensity("k", "compact", null)).toBe(false);
  });

  it("never goes under 44 px on touch", () => {
    expect(rowPitch("compact", false)).toBe(40);
    expect(rowPitch("compact", true)).toBe(44);
    expect(gridPitch("compact", false)).toBe(24);
    expect(gridPitch("compact", true)).toBe(44);
    expect(gridPitch("comfortable", true)).toBe(44);
    expect(other("compact")).toBe("comfortable");
  });

  it("the tokens in CSS agree with the numbers", () => {
    const css = readFileSync("src/prefs/density.css", "utf8");
    expect(css).toMatch(/\[data-density="compact"\][^}]*--row-h: 40px/);
    expect(css).toMatch(/--grid-row-h: 24px/);
    expect(css).toMatch(/pointer: coarse[\s\S]*--row-h: 44px/);
    expect(css).toMatch(/pointer: coarse[\s\S]*--grid-row-h: 44px/);
  });
});
