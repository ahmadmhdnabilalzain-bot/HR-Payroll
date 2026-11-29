import { chromium } from "@playwright/test";

const BASE = "http://localhost:4323";
const OUT = "/tmp/claude-0/-home-user-HR-Payroll/09d89676-05e1-55eb-ba54-2ca156cd70fb/scratchpad/";
const browser = await chromium.launch({ args: [
  "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });

async function run(name, vp, scheme) {
  const ctx = await browser.newContext({ viewport: vp, colorScheme: scheme,
    permissions: ["camera", "geolocation"],
    geolocation: { latitude: 24.4539, longitude: 54.3773 },
    storageState: { cookies: [], origins: [{ origin: BASE, localStorage: [
      { name: "opening", value: "seen" }, { name: "signedIn", value: "employee" }] }] } });
  const page = await ctx.newPage();
  const hop = async (h) => { await page.evaluate((x) => { location.hash = x; }, h);
    await page.getByRole("heading", { level: 1 }).waitFor(); await page.waitForTimeout(500); };
  await page.goto(`${BASE}/#/`);
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}${name}-home.png` });
  await hop("#/me/clock");
  await page.getByRole("button", { name: "Clock in", exact: true }).first().click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}${name}-notice.png` });
  await page.getByRole("button", { name: "Agree and continue" }).click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}${name}-camera.png` });
  await page.getByRole("button", { name: /Take photo and clock in/i }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}${name}-taken.png` });
  await page.getByRole("button", { name: /Confirm: clock in/ }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}${name}-working.png` });
  await hop("#/me/attendance");
  await page.screenshot({ path: `${OUT}${name}-month.png`, fullPage: true });
  await ctx.close();
}
await run("phone-light", { width: 390, height: 844 }, "light");
await run("phone-dark", { width: 390, height: 844 }, "dark");
await run("laptop-light", { width: 1280, height: 800 }, "light");
await run("laptop-dark", { width: 1280, height: 800 }, "dark");
await browser.close();
