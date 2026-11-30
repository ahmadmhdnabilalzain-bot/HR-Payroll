// Builds the "story after sign-off" state the demo script reaches after
// step 1.3 plus P3 (insights demo data), and saves sessionStorage so
// shoot.mjs --state can start from it. Run from apps/web.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const out = process.argv[2] ?? "state-signed.json";
const b = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => {
  localStorage.setItem("opening", "seen");
  if (!localStorage.getItem("signedIn")) {
    localStorage.setItem("signedIn", "hr");
  }
});
const p = await ctx.newPage();
await p.goto("http://localhost:4317/");
const log = (s) => console.log(s);
for (let i = 0; i < 2; i++) {
  await p.getByRole("button", { name: "Enter bank details" }).first()
    .click();
  await p.getByRole("button", { name: "Fill from bank letter" }).click();
  await p.getByRole("button", { name: "Save and check" }).click();
  await p.waitForTimeout(1500);
}
log(await p.locator("main").innerText().then((t) => t.slice(0, 200)));
await p.evaluate(() => { location.hash = "#/insights/import"; });
await p.waitForTimeout(800);
for (const n of ["Use demo data for Website",
  "Use demo data for Social media"]) {
  await p.getByRole("button", { name: n }).click().catch((e) =>
    log("insights: " + String(e).slice(0, 80)));
  await p.waitForTimeout(400);
}
await p.evaluate(() => { location.hash = "#/"; });
await p.getByRole("button", { name: /^Signed in as/ }).click();
await p.getByRole("menuitemradio", { name: /General manager/ }).click();
await p.waitForTimeout(800);
await p.getByRole("button", { name: "Sign off October pay" }).click();
await p.waitForTimeout(1500);
log(await p.locator("main").innerText().then((t) => t.slice(0, 200)));
await p.waitForTimeout(600);
const s = await p.evaluate(() => Object.fromEntries(
  Object.entries(sessionStorage)));
writeFileSync(out, JSON.stringify(s));
log("saved " + out + " keys=" + Object.keys(s).join(","));
await b.close();
