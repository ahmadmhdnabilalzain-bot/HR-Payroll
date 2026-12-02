import assert from "node:assert/strict";
import { test } from "node:test";
import { checkAll, distance, NEED, ratio } from "./palette-check.mjs";

test("distance and ratio match reference values", () => {
  assert.equal(distance("#336699", "#336699"), 0);
  assert.equal(ratio("#000000", "#ffffff").toFixed(1), "21.0");
  // A clay red and a deep green draw close for a protanope.
  assert.ok(distance("#d0644b", "#0b6b57", "protan") <
    distance("#d0644b", "#0b6b57") / 2);
});

test("the thresholds are the documented ones", () => {
  assert.deepEqual(NEED, { contrast: 3, adjacentCvd: 8,
    adjacentSight: 15, anyCvd: 4, anySight: 9, seqStep: 0.05 });
});

test("the chart palette passes in all four themes", () => {
  assert.deepEqual(checkAll(), []);
});

test("a palette of near-identical colours fails", () => {
  const css = ":root {\n" + [1, 2, 3, 4, 5, 6].map((i) =>
    `  --color-chart-${i}: #0b6b5${i};`).join("\n") + "\n" +
    [1, 2, 3, 4, 5].map((i) =>
      `  --color-chart-seq-${i}: #0b6b57;`).join("\n") +
    "\n  --color-surface: #ffffff;\n  --color-bg: #f4f6f8;\n}\n" +
    ["dark", "sunlit", "oled"].map((t) =>
      `:root[data-theme="${t}"] {\n}\n`).join("");
  assert.ok(checkAll(css).length > 10);
});
