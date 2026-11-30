import { open } from "./lib.mjs";
const { browser, page, errors } = await open();
const info = await page.evaluate(() => {
  const t = (el) => (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 40);
  return {
    h1: document.querySelector("main h1")?.innerText,
    rail: [...document.querySelectorAll("nav a[href]")].slice(0, 40).map((a) => t(a) + " -> " + a.getAttribute("href")),
    buttons: [...document.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().width > 0).slice(0, 60).map((b) => t(b) + (b.getAttribute("aria-haspopup") ? " [popup]" : "")),
    tabs: [...document.querySelectorAll("[role=tab],[data-glide] a,[data-glide] button")].map(t),
    anims: document.getAnimations().map((a) => (a.animationName || a.transitionProperty || "waapi") + ":" + a.playState + ":" + (a.effect?.target?.className || "").toString().slice(0, 40)),
  };
});
console.log(JSON.stringify(info, null, 1)); console.log(errors);
await browser.close();
