import { expect, test, type Page } from "@playwright/test";
import { scan, type Found } from "./overlap-scan";

/**
 * Self-tests of the overlap detector (overlap-scan.ts) on small fixture
 * pages. A detector that misses a true overlap, or flags a nested,
 * hidden or off-screen control, would make the route walk meaningless,
 * so these run first in the walks.
 */
test.use({ viewport: { width: 1280, height: 720 } });

let page: Page;

async function found(html: string): Promise<Found[]> {
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8">` +
    `<style>body{margin:0;font:14px sans-serif}</style></head>` +
    `<body>${html}</body></html>`);
  return page.evaluate(scan);
}

test.beforeEach(async ({ page: p }) => {
  page = p;
});

test("detector: a true overlap of two buttons is caught", async () => {
  const f = await found(
    `<button style="position:absolute;left:100px;top:100px;` +
    `width:100px;height:40px">Alpha</button>` +
    `<button style="position:absolute;left:170px;top:110px;` +
    `width:100px;height:40px">Beta</button>`);
  expect(f.map((x) => [x.kind, x.group])).toEqual([["overlap", "other"]]);
});

test("detector: a button side by side with another is not flagged",
  async () => {
    const f = await found(
      `<button style="position:absolute;left:100px;top:100px;` +
      `width:100px;height:40px">Left</button>` +
      `<button style="position:absolute;left:200px;top:100px;` +
      `width:100px;height:40px">Right</button>`);
    expect(f).toEqual([]);
  });

test("detector: a control inside a link is nested, not an overlap",
  async () => {
    const f = await found(
      `<a href="#x" style="display:block;width:300px;height:80px">` +
      `<button>Inside</button></a>`);
    expect(f.map((x) => [x.kind, x.group])).toEqual([["nested", "other"]]);
    expect(f[0]!.a).toContain("a ");
    expect(f[0]!.b).toContain("button");
  });

test("detector: a control far below the fold is not flagged",
  async () => {
    const f = await found(
      `<button style="position:absolute;left:100px;top:3000px;` +
      `width:100px;height:40px">Far</button>`);
    expect(f).toEqual([]);
  });

test("detector: a control in a closed details is not flagged",
  async () => {
    const f = await found(
      `<details><summary>More</summary>` +
      `<button style="width:120px;height:44px">Hidden</button></details>` +
      `<button style="margin-top:10px;width:120px;height:44px">Shown</button>`);
    expect(f).toEqual([]);
  });

test("detector: a button under a fixed panel is covered", async () => {
  const f = await found(
    `<button style="position:fixed;top:300px;left:300px;width:120px;` +
    `height:44px">Under</button>` +
    `<div style="position:fixed;top:290px;left:290px;width:200px;` +
    `height:80px;background:rgba(0,0,0,.1)"></div>`);
  expect(f.map((x) => [x.kind, x.group])).toEqual([["covered", "other"]]);
});

test("detector: content below a sticky header is not covered", async () => {
  const f = await found(
    `<header style="position:sticky;top:0;height:80px;` +
    `background:#fff">Header</header>` +
    `<button style="margin:20px;width:120px;height:44px">Low</button>` +
    `<div style="height:1200px"></div>`);
  expect(f).toEqual([]);
});

test("detector: a pill over a row button is grouped as pill", async () => {
  const f = await found(
    `<div data-testid="context-pill" style="position:fixed;right:16px;` +
    `bottom:16px"><button style="width:44px;height:44px">Fab</button>` +
    `</div>` +
    `<button style="position:absolute;left:1200px;top:650px;` +
    `width:80px;height:40px">Row</button>`);
  expect(f.map((x) => [x.kind, x.group])).toEqual([["overlap", "pill"]]);
});
