import { open } from "./lib.mjs";
const { browser, page } = await open(1440, 900);
console.log(await page.evaluate(() => { const h = document.querySelector("header"); 
  return [...h.querySelectorAll("input,button,[role=combobox],[role=search]")].map((e) => e.tagName + "|" + (e.getAttribute("role")||"") + "|" + (e.getAttribute("placeholder")||"") + "|" + (e.getAttribute("aria-label")||"") + "|" + e.innerText.slice(0,40)); }));
await browser.close();
