import { expect, test } from "@playwright/test";
import { webkit, devices } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LIMITS, DEVICES } from "./devices/matrix.mjs";
import { probe } from "./devices/probe.mjs";
import { runConfig } from "./devices/run-matrix.mjs";

/**
 * The phone device check, kept honest. The full matrix is
 * `pnpm e2e:devices` (devices/run.mjs, hours of browser time: not run
 * here). This spec, run by the `devices` shard in the desktop project,
 * proves the measuring itself:
 *  - known-answer pages: every check must flag the broken page and
 *    pass the sound one (a check that cannot fail proves nothing);
 *  - a smoke walk of Home and the command palette on an iPhone 14 in
 *    WebKit against the built app.
 */
const BAD = `<!doctype html><meta name=viewport content="width=device-width">
<style>
 body{margin:0;font:16px sans-serif}
 .wide{width:700px;height:20px;background:#ccc}
 .tiny{width:20px;height:20px}
 .halo{position:relative;width:20px;height:20px}
 .halo::after{content:"";position:absolute;inset:-14px}
 .ok44{width:44px;height:44px}
 .bar{position:fixed;inset-inline:0;inset-block-end:0;height:50px;
  background:#eee}
 .bar.safe{padding-block-end:env(safe-area-inset-bottom)}
 .clip{width:40px;overflow:hidden;white-space:nowrap}
 .scroller{width:200px;overflow-x:auto}
 .scroller div{width:900px;height:10px;background:#9cf}
 input.small{font-size:13px}
 input.fine{font-size:16px}
</style>
<div class=wide id=wide></div>
<button class=tiny id=tiny>x</button>
<button class=halo id=halo>y</button>
<button class=ok44 id=ok44>z</button>
<label id=lab style="display:inline-block;width:48px;height:48px">
 <input type=checkbox style="width:16px;height:16px"></label>
<p>See <a href="#" id=prose>the policy</a> for details of the rules.</p>
<div class=scroller><div>
<button id=hid style="margin-left:800px">h</button></div></div>
<input class=small id=small value=a><input class=fine id=fine value=b>
<div class=clip id=clip>AED 1,234,567.00</div>
<div id=plain>AED 1,234.00</div>
<div class="bar" id=bad></div>
`;

const GOOD_BAR = `<!doctype html>
<meta name=viewport content="width=device-width">
<style>.bar{position:fixed;inset-inline:0;inset-block-end:0;height:50px;
 padding-block-end:env(safe-area-inset-bottom)}</style><div class=bar></div>`;

const RTL = `<!doctype html><html dir=rtl><meta name=viewport
 content="width=device-width"><body style="margin:0">
<div style="position:absolute;left:-60px;width:100px;height:20px">x</div>`;

// The probe is plain JS: its result is read by shape, not by type.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function measure(html: string): Promise<any> {
  const browser = await webkit.launch({ args: [] });
  try {
    const ctx = await browser.newContext({ ...devices["iPhone 14"] });
    const page = await ctx.newPage();
    await page.setContent(html);
    return await page.evaluate(probe, { ...LIMITS, covered: true });
  } finally {
    await browser.close();
  }
}

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough");
});

test("the checks flag a broken page and pass the sound parts", async () => {
  const m = await measure(BAD);
  expect(m.hscroll.over, "a 700 px bar on a 390 px phone").toBe(true);
  const cut = m.cutoff.map((c: { sel: string }) => c.sel).join("|");
  expect(cut).toContain("div#wide");
  expect(cut, "a scroller's wide child is held")
    .not.toContain("scroller");
  const tap = m.tapPage.map((t: { sel: string }) => t.sel).join("|");
  expect(tap).toContain("button#tiny");
  expect(tap, "a pseudo-element hit area is a 44 px target")
    .not.toContain("button#halo");
  expect(tap).not.toContain("button#ok44");
  expect(tap, "a checkbox inside a 48 px label").not.toContain("checkbox");
  expect(tap, "an inline link in a paragraph").not.toContain("a#prose");
  const font = m.inputFont.map((t: { sel: string }) => t.sel).join("|");
  expect(font).toContain("input#small");
  expect(font).not.toContain("input#fine");
  expect(m.scrollers[0].first).toContain("button#hid");
  expect(m.bars.map((b: { ok: boolean }) => b.ok)).toEqual([false]);
  const money = m.amounts.map((a: { sel: string; why: string }) =>
    `${a.sel}:${a.why}`).join("|");
  expect(money).toContain("div#clip.clip \"AED 1,234,567.00\":clipped");
  expect(money).not.toContain("plain");
});

test("a bar with the safe-area padding passes", async () => {
  const m = await measure(GOOD_BAR);
  expect(m.bars.map((b: { ok: boolean }) => b.ok)).toEqual([true]);
});

test("a right-to-left page cut off on the left is flagged", async () => {
  const m = await measure(RTL);
  expect(m.state.dir).toBe("rtl");
  expect(m.cutoff.length).toBeGreaterThan(0);
});

test("the phone walk measures Home and the palette", async ({ baseURL }) => {
  const iphone = DEVICES.find((d: { name: string }) =>
    d.name === "iPhone 14");
  const out = mkdtempSync(join(tmpdir(), "devices-"));
  const records = await runConfig({ device: iphone, orientation: "portrait",
    lang: "en" }, { out, shots: join(out, "shots"), base: baseURL,
    roles: ["hr"], routes: ["home", "palette"], resume: false,
    log: () => undefined });
  expect(records.map((r: { status: string }) => r.status))
    .toEqual(["ok", "ok"]);
  expect(records[0].m.state.h1).not.toBe("");
  expect(records[1].opened).toMatch(/touch|keyboard/);
});
