import { test } from "@playwright/test";

test("probe overflow", async ({ page }) => {
  const lang = process.env["PROBE_LANG"] ?? "en";
  await page.addInitScript((l) => {
    localStorage.setItem("prefs", JSON.stringify({ lang: l,
      theme: "light" }));
  }, lang);
  await page.goto(`/${process.env["PROBE_HASH"] ?? "#/home"}`);
  await page.waitForTimeout(1200);
  const out = await page.evaluate(() => {
    const w = window.innerWidth;
    const hits: string[] = [];
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && (r.right > w + 1 || r.left < -1)) {
        hits.push(`${el.tagName}.${(el.className?.toString() ?? "")
          .slice(0, 40)} L${Math.round(r.left)} R${Math.round(r.right)}`);
      }
    }
    return { doc: document.documentElement.scrollWidth, w,
      hits: hits.slice(0, 12) };
  });
  console.log(JSON.stringify(out, null, 1));
});
