import { chromium, open, shot } from "./lib.mjs";
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
for (const theme of ["dark", "oled", "sunlit"]) {
  const { ctx, page } = await open(browser, { role: "hr", prefs: { lang: "en", theme } });
  await page.waitForTimeout(3000);
  await shot(page, `home--hr-desktop-${theme}`);
  await ctx.close();
}
await browser.close();
