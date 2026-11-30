import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  failures, ratio, themeColours, THEMES, TOKENS,
} from "./contrast-themes.mjs";

const css = readFileSync(TOKENS, "utf8");

test("ratio matches the WCAG reference values", () => {
  assert.equal(ratio("#000000", "#ffffff").toFixed(1), "21.0");
  assert.equal(ratio("#777777", "#ffffff").toFixed(2), "4.48");
});

for (const theme of THEMES) {
  test(`${theme}: every semantic pair passes WCAG 2.2 AA`, () => {
    assert.deepEqual(failures(css, theme), []);
  });
}

test("sunlit and oled resolve their own surface colours", () => {
  assert.equal(themeColours(css, "sunlit").bg, "#ffffff");
  assert.equal(themeColours(css, "oled").bg, "#000000");
  assert.notEqual(themeColours(css, "dark").bg, "#000000");
});
