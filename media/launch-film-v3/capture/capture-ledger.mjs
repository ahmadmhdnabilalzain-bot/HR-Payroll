// The sign-off walk (follows apps/web/e2e/ledger.spec.ts): HR fixes the two bank details, the General manager signs
// the run off, its journal posts. Captures every state worth a shot, in one browser context (state lives in the page).
//   node capture-ledger.mjs [dsf]     BASE defaults to http://localhost:4190
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire(path.resolve(HERE, "../../../apps/web/package.json"));
const { chromium } = req("@playwright/test");
const BASE = process.env.BASE ?? "http://localhost:4190";
const OUT = process.env.CAP_OUT ?? "/tmp/claude-0/media/v3/cap";
fs.mkdirSync(OUT, { recursive: true });
const dsf = Number(process.argv[2] ?? 2);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--disable-dev-shm-usage", "--hide-scrollbars"] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dsf, locale: "en-GB", timezoneId: "Asia/Dubai", reducedMotion: "reduce" });
await ctx.addInitScript(() => { try { if (!localStorage.getItem("signedIn")) { localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", "hr"); } } catch {} });
const p = await ctx.newPage();
const shot = async (name) => { await p.waitForTimeout(700); await p.screenshot({ path: path.join(OUT, name + ".png") }); console.log("ok", name); };
const go = async (h) => { await p.goto(BASE + "/" + h, { waitUntil: "networkidle" }); await p.waitForTimeout(500); };

await go("#/ledger/journals");
await shot("L0-journals-empty");
await go("#/pay-run/fix");
await shot("L1-fix");
for (let i = 0; i < 2; i++) {
  await p.getByRole("button", { name: "Enter IBAN" }).first().click();
  if (i === 0) await shot("L2-iban-form");
  await p.getByRole("button", { name: "Fill from bank letter" }).click();
  if (i === 0) await shot("L3-iban-filled");
  await p.getByRole("button", { name: "Save and check" }).click();
  await p.waitForTimeout(400);
}
await shot("L4-fixed");
await go("#/pay-run/approve");
await p.getByRole("button", { name: /Demo: switch to Khalid Al Nuaimi/ }).click();
await p.waitForTimeout(500);
await shot("L5-approve-gm");
await p.getByLabel(/I reviewed the changes/).check();
await shot("L6-approve-checked");
await p.getByRole("button", { name: "Sign off pay run" }).click();
await shot("L7-signoff-dialog");
await p.getByRole("button", { name: "Sign off anyway" }).click();
await p.getByText("Sign-off recorded").waitFor({ timeout: 8000 });
await shot("L8-signed");
await go("#/ledger/journals");
await shot("L9-journals-posted");
await p.getByRole("link", { name: "PR-0001" }).first().click();
await p.getByRole("heading", { level: 1, name: "Journal PR-0001" }).waitFor();
await shot("L10-journal-pr");
await p.evaluate("document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+50&&['auto','scroll'].includes(getComputedStyle(e).overflowY))e.scrollTop=e.scrollHeight});window.scrollTo(0,document.body.scrollHeight)");
await shot("L10b-journal-totals");
await go("#/ledger/trial");
await shot("L11-trial");
await b.close();
