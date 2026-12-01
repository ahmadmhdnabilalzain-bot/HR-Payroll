// The sign-off walk (after ../../capture/capture-ledger.mjs): HR fixes the two bank details, the General manager
// signs the run off, its journal posts. One browser context: the state lives in the page.   node walk.mjs
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const HERE = path.dirname(fileURLToPath(import.meta.url)), PUB = path.resolve(HERE, "../../kit/public"), BASE = process.env.BASE ?? "http://localhost:4190";
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: Number(process.env.VW ?? 1440), height: Number(process.env.VH ?? 900) }, deviceScaleFactor: Number(process.env.DSF ?? 2), locale: "en-GB", timezoneId: "Asia/Dubai", reducedMotion: "reduce" });
await ctx.addInitScript(() => { try { if (!localStorage.getItem("signedIn")) { localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", "hr"); } } catch {} });
const p = await ctx.newPage(); const texts = {};
const PRE = process.env.PRE ?? "r-"; const shot = async (name0) => { const name = name0.replace(/^r-/, PRE); await p.waitForTimeout(700); await p.screenshot({ path: `${PUB}/cap/${name}.png` }); await p.screenshot({ path: `${PUB}/cap1x/${name}.jpg`, type: "jpeg", quality: 92, scale: "css" }); texts[name] = (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, " "); console.log("ok", name); };
const go = async (h) => { await p.goto(BASE + "/" + h, { waitUntil: "networkidle" }); await p.waitForTimeout(500); };
await go("#/pay-run/fix");
for (let i = 0; i < 2; i++) {
  await p.getByRole("button", { name: "Enter IBAN" }).first().click();
  await p.getByRole("button", { name: "Fill from bank letter" }).click();
  if (i === 0) await shot("r-L3-iban-filled");
  await p.getByRole("button", { name: "Save and check" }).click(); await p.waitForTimeout(400);
}
await shot("r-L4-fixed");
await go("#/pay-run/approve");
await p.getByRole("button", { name: /Demo: switch to Khalid Al Nuaimi/ }).click(); await p.waitForTimeout(500);
await shot("r-L5-approve-gm");
await p.getByLabel(/I reviewed the changes/).check();
await p.getByRole("button", { name: "Sign off pay run" }).click(); await p.waitForTimeout(500);
const any = p.getByRole("button", { name: "Sign off anyway" }); if (await any.count()) await any.click();
await p.getByText("Sign-off recorded").waitFor({ timeout: 8000 });
await shot("r-L8-signed");
await go("#/pay-run/pay"); await shot("r-L8b-file");
await go("#/ledger/journals"); await shot("r-L9-journals-posted");
await p.getByRole("link", { name: "PR-0001" }).first().click();
await p.getByRole("heading", { level: 1, name: "Journal PR-0001" }).waitFor();
await shot("r-L10-journal-pr");
const tf = `${HERE}/texts.json`; fs.writeFileSync(tf, JSON.stringify({ ...JSON.parse(fs.readFileSync(tf, "utf8")), ...texts }, null, 1)); await b.close();
