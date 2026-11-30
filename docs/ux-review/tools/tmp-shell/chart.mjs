import { chromium, open, go } from "./lib.mjs";
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
for (const theme of ["light", "dark", "oled"]) {
  const { ctx, page } = await open(browser, { role: "hr", prefs: { lang: "en", theme } });
  await page.waitForTimeout(2500);
  console.log(theme, JSON.stringify(await page.evaluate(() => {
    const svg = [...document.querySelectorAll("main svg")].find((s) => s.getBoundingClientRect().width > 300);
    const out = { svgW: svg && Math.round(svg.getBoundingClientRect().width) };
    out.marks = [...svg.querySelectorAll("circle, path, line, polyline")].slice(0, 12).map((e) => { const s = getComputedStyle(e); return `${e.tagName} fill=${s.fill} stroke=${s.stroke} op=${s.opacity}`; });
    const wrap = svg.parentElement;
    out.labels = [...wrap.parentElement.querySelectorAll("*")].filter((e) => /^AED\s*9/.test(e.textContent.trim()) && e.children.length <= 3).slice(0, 4).map((e) => { const s = getComputedStyle(e); return `${e.tagName}.${String(e.className.baseVal ?? e.className).split(" ")[0]} "${e.textContent.trim().slice(0, 16)}" color=${s.color} fill=${s.fill} bg=${s.backgroundColor} op=${s.opacity} vis=${s.visibility}`; });
    return out;
  })));
  if (theme === "light") {
    // pay count race
    for (const t of [0, 1500, 3000]) { await page.waitForTimeout(t ? 1500 : 0); console.log("rail counts", await page.evaluate(() => [...document.querySelectorAll("aside [data-row] a")].map((a) => a.innerText.replace(/\n/g, " ")).join(" | "))); }
    await go(page, "#/crm", 800); await go(page, "#/", 800);
    console.log("after visiting crm", await page.evaluate(() => [...document.querySelectorAll("aside [data-row] a")].map((a) => a.innerText.replace(/\n/g, " ")).join(" | ")));
  }
  await ctx.close();
}
await browser.close();
