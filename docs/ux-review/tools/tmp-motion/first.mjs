import { open, BASE } from "./lib.mjs";
const OUT = "../../docs/ux-review/shots/motion";
const mode = process.argv[2] || "default"; // default | film | throttle
const { browser, ctx, page, errors } = await open({ seen: false, nogoto: true });
const cdp = await ctx.newCDPSession(page);
if (mode === "throttle") { await cdp.send("Network.enable"); await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: 500 * 1024 / 8, uploadThroughput: 500 * 1024 / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 }); }
if (mode === "fast3g") { await cdp.send("Network.enable"); await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 }); }
if (mode === "cpu4") { await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 }); }
let bytes = 0, reqs = 0; page.on("response", async (r) => { reqs++; const l = Number(r.headers()["content-length"] || 0); bytes += l; });
const t0 = Date.now();
const nav = page.goto(BASE + (mode === "film" ? "/?film=1" : "/"), { waitUntil: "commit" }).catch((e) => console.log("goto", String(e).slice(0, 80)));
const snap = () => page.evaluate(() => { const w = document.querySelector("[data-mode='webgl'],[data-mode='static']"); const sk = [...document.querySelectorAll("button")].filter((b) => /^skip$/i.test(b.innerText.trim()) || /skip/i.test(b.className));
  const shell = document.querySelector("[inert]");
  return { root: document.getElementById("root")?.childElementCount ?? -1, bg: getComputedStyle(document.body).backgroundColor, welcome: w?.dataset.mode ?? null, leaving: w?.dataset.leaving !== undefined, canvas: !!document.querySelector("canvas"),
    skip: sk.map((b) => b.innerText.trim() + "@" + Math.round(b.getBoundingClientRect().right) + "," + Math.round(b.getBoundingClientRect().top)).slice(0, 2), inert: shell ? shell.tagName + "." + String(shell.className).slice(0, 24) : null,
    h1: document.querySelector("main h1")?.innerText ?? null, skel: document.querySelectorAll("[class*='bone'],[class*='skeleton']").length, boot: !!document.querySelector("#boot-fallback[data-show]"), text: document.body.innerText.trim().length,
    fcp: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? -1) }; }).catch(() => ({ err: "nav" }));
const marks = mode.match(/throttle|fast3g|cpu4/) ? [200, 600, 1500, 3000, 6000, 10000, 15000, 25000, 40000, 60000, 80000, 100000] : mode === "film" ? [200, 600, 1500, 3000, 5000, 8000, 11000, 15000] : [200, 600, 1500, 3000];
let firstH1 = null;
for (const m of marks) { const wait = m - (Date.now() - t0); if (wait > 0) await page.waitForTimeout(wait); const s = await snap(); console.log(`${mode} @${m}ms`, JSON.stringify(s), `reqs=${reqs} bytes=${(bytes / 1024 | 0)}KB`);
  if ([200, 600, 1500].includes(m) || (mode === "film" && [3000, 8000].includes(m)) || (mode.match(/throttle|fast3g/) && [6000, 15000].includes(m))) await page.screenshot({ path: `${OUT}/first-${mode}-${m}.jpg`, type: "jpeg", quality: 50 }).catch(() => {});
  if (s.h1 && !s.inert && firstH1 === null) { firstH1 = m; if (mode.match(/throttle|fast3g|cpu4/)) break; } }
await nav;
console.log("nav timing", JSON.stringify(await page.evaluate(() => { const n = performance.getEntriesByType("navigation")[0]; const res = performance.getEntriesByType("resource"); return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), fcp: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? -1), nRes: res.length, transfer: Math.round(res.reduce((a, r) => a + (r.transferSize || 0), 0) / 1024) + "KB", decoded: Math.round(res.reduce((a, r) => a + (r.decodedBodySize || 0), 0) / 1024) + "KB", biggest: res.sort((a, b) => b.decodedBodySize - a.decodedBodySize).slice(0, 4).map((r) => r.name.split("/").pop() + " " + Math.round(r.decodedBodySize / 1024) + "KB " + Math.round(r.responseEnd) + "ms") }; })));
if (mode === "film") { // skip button test on replay
  await page.goto(BASE + "/?film=1#/welcome"); await page.waitForTimeout(2500); const sk = page.getByRole("button", { name: /^Skip$/ }); console.log("skip count", await sk.count()); if (await sk.count()) { const t = Date.now(); await sk.first().click(); await page.waitForSelector("main h1"); console.log("skip -> h1 in", Date.now() - t, "ms", await page.evaluate(() => location.hash)); } }
console.log(errors); await browser.close();
