import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) =>
  readFileSync(new URL(p, import.meta.url), "utf8");

/** Every inline script in index.html needs its hash in the CSP. */
describe("CSP hash of the inline pre-paint script", () => {
  const html = read("../../index.html");
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map((m) => m[1] ?? "");
  it("has exactly one inline script", () => {
    expect(inline).toHaveLength(1);
  });
  for (const file of ["render.yaml", "render.live.yaml"]) {
    it(`${file} allows it by hash`, () => {
      const hash = createHash("sha256").update(inline[0] ?? "")
        .digest("base64");
      expect(read(`../../../../${file}`)).toContain(`'sha256-${hash}'`);
    });
  }
});
