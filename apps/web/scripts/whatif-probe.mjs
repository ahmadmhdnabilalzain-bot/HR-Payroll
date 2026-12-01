// What-if overflow probe (gate B): the page #/intel/whatif at several widths,
// both modes, every option of every select, on WebKit and Chromium.
//   node scripts/whatif-probe.mjs <base> [--also-sweep]
import { chromium, devices, webkit } from "@playwright/test";
const BASE = process.argv[2];
const ROLE = { gm: /^General manager/ };
const widths = [320, 360, 375, 393];
const out = [];
const eng = { webkit, chromium };
for (const [en, type] of Object.entries(eng)) {
  const browser = await type.launch(en === "chromium" ? { args: ["--disable-dev-shm-usage"] } : {});
  const profiles = [...widths.map((w) => ({ name: `${w}x740`, ctx: { viewport: { width: w, height: 740 } } }))];
  if (en === "webkit") profiles.push({ name: "iPhone SE (3rd gen) profile", ctx: devices["iPhone SE (3rd gen)"] });
  for (const prof of profiles) {
    for (const role of ["hr", "gm"]) {
      for (const via of role === "hr" ? ["direct", "after-sweep"] : ["direct"]) {
        const { defaultBrowserType, ...ctxOpts } = prof.ctx;
        const ctx = await browser.newContext({ ...ctxOpts, storageState: { cookies: [], origins: [{ origin: BASE,
          localStorage: [{ name: "opening", value: "seen" }, { name: "signedIn", value: "hr" }] }] } });
        const page = await ctx.newPage();
        await page.goto(BASE + "/");
        await page.getByRole("heading", { level: 1 }).first().waitFor();
        if (role !== "hr") {
          await page.getByRole("button", { name: /Signed in as/ }).first().click();
          await page.getByRole("menuitemradio", { name: ROLE[role] }).first().click();
          await page.waitForTimeout(400);
        }
        if (via === "after-sweep") {
          for (const h of ["#/intel/room", "#/intel/exit", "#/intel/emirati", "#/intel/equity"]) {
            await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(500);
          }
        }
        await page.evaluate(() => { location.hash = "#/intel/whatif"; });
        await page.waitForTimeout(900);
        const w = () => page.evaluate(() => ({ sw: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), iw: innerWidth }));
        const rec = async (what) => {
          const m = await w();
          out.push({ en, prof: prof.name, role, via, what, sw: m.sw, iw: m.iw, over: m.sw > m.iw + 1 });
        };
        await rec("initial");
        for (const mode of ["end", "contract"]) {
          const modeSel = page.locator("main select").nth(1);
          await modeSel.selectOption(mode).catch(() => {});
          await page.waitForTimeout(300);
          await rec(`mode ${mode}`);
          const n = await page.locator("main select").count();
          for (let i = 0; i < n; i += 1) {
            const sel = page.locator("main select").nth(i);
            const all = await sel.locator("option").evaluateAll((os) => os.map((o) => o.value));
            const opts = all.length <= 5 ? all : [0, 1, Math.floor(all.length / 2), all.length - 2, all.length - 1].map((k) => all[k]);
            for (const v of opts) {
              await sel.selectOption(v).catch(() => {});
              await page.waitForTimeout(120);
              await rec(`${mode} select#${i}=${v}`);
            }
          }
          // add a deduction row if there is such a button
          const add = page.getByRole("button", { name: /deduction/i }).first();
          if (await add.count()) { await add.click().catch(() => {}); await page.waitForTimeout(200); await rec(`${mode} +deduction`);
            const m2 = await page.locator("main select").count();
            for (let i = n; i < m2; i += 1) {
              const sel = page.locator("main select").nth(i);
              const opts = await sel.locator("option").evaluateAll((os) => os.map((o) => o.value));
              for (const v of opts) { await sel.selectOption(v).catch(() => {}); await page.waitForTimeout(120); await rec(`${mode} deduction select#${i}=${v}`); }
            }
          }
        }
        await ctx.close();
      }
    }
  }
  await browser.close();
}
const bad = out.filter((o) => o.over);
console.log(`${out.length} measurements, ${bad.length} overflow`);
const seen = new Set();
for (const b of bad) { const k = `${b.en} ${b.prof} ${b.role} ${b.via} ${b.sw}/${b.iw}`; if (!seen.has(k)) { seen.add(k); console.log(k, "first at:", b.what); } }
process.exit(bad.length ? 1 : 0);
