import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const T="../../docs/ux-review/tools", O="../../docs/ux-review/shots/insights";
const vp=process.argv[2]||"desktop"; const dims={desktop:[1440,900],phone:[390,844]}[vp];
const state=JSON.parse(readFileSync(T+"/state-signed.json","utf8"));
const browser=await chromium.launch({args:["--disable-dev-shm-usage"]});
const ctx=await browser.newContext({viewport:{width:dims[0],height:dims[1]},deviceScaleFactor:1,isMobile:vp==="phone",hasTouch:vp==="phone"});
await ctx.addInitScript(([r,st])=>{try{localStorage.setItem("opening","seen");if(!sessionStorage.getItem("__ux_seeded")){localStorage.setItem("signedIn",r);for(const [k,v] of Object.entries(st))sessionStorage.setItem(k,v);sessionStorage.setItem("__ux_seeded","1");}}catch{}},["gm",state]);
const page=await ctx.newPage(); page.on("pageerror",e=>console.log("PAGEERR",String(e).slice(0,150)));
const shot=async n=>{await page.screenshot({path:`${O}/walk-${n}--gm-${vp}.jpg`,type:"jpeg",quality:58});};
const log=(...a)=>console.log(...a);
const go=async h=>{await page.evaluate(x=>{location.hash=x},h);await page.waitForTimeout(900);};
await page.goto("http://localhost:4317/"); await page.waitForSelector("main");
await go("#/reports/dashboard-exec");
// chart below fold: state before scroll, then after
const bars=()=>page.evaluate(()=>[...document.querySelectorAll("main svg[class*='_svg_'] rect")].map(r=>Math.round(r.getBoundingClientRect().height)));
log("exec bars before scroll",await bars());
await page.evaluate(()=>{const s=document.querySelector("main svg[class*='_svg_']"); s&&s.scrollIntoView({block:"center"})});
await page.waitForTimeout(150); await shot("01b-exec-chart-150ms");
await page.waitForTimeout(1200); log("exec bars after scroll",await bars()); await shot("01-exec-chart");
log("exec svg text",await page.evaluate(()=>[...document.querySelectorAll("main svg[class*='_svg_'] text")].map(t=>t.textContent).join("|")));
// rail Reports
if(vp==="desktop"){ await page.click("nav a:has-text('Reports'), aside a:has-text('Reports')").catch(e=>log("rail click fail",String(e).slice(0,100))); }
else { await go("#/reports"); }
await page.waitForTimeout(900); log("after rail hash",await page.evaluate(()=>location.hash), "rail href", await page.evaluate(()=>[...document.querySelectorAll("a")].filter(a=>a.innerText.trim().startsWith("Reports")).map(a=>a.getAttribute("href")+"@"+Math.round(a.getBoundingClientRect().left)).join(",")));
log("ask on this page?", await page.evaluate(()=>/Ask for a report/.test(document.querySelector("main").innerText)), "tab strip has Reports/All?", await page.evaluate(()=>[...document.querySelectorAll("main nav a")].map(a=>a.innerText.trim()).join(" | ")));
await go("#/reports"); await shot("02-reports-index");
const box=page.getByRole("textbox",{name:/ask for a report/i}).first();
log("ask boxes",await page.getByRole("textbox",{name:/ask/i}).count(), await page.evaluate(()=>[...document.querySelectorAll("main input,main textarea")].map(i=>(i.getAttribute("aria-label")||i.placeholder||i.name)+"@"+Math.round(i.getBoundingClientRect().top))));
const inp=(await box.count())?box:page.locator("main input[type=text],main input[type=search],main textarea").first();
await inp.fill("variance for september"); await page.waitForTimeout(300); await shot("03-ask-typed");
await page.getByRole("button",{name:/show report/i}).first().click(); await page.waitForTimeout(1200);
log("after show hash",await page.evaluate(()=>location.hash),"| scrollY",await page.evaluate(()=>scrollY)); await shot("04-ask-answer");
log("answer text",await page.evaluate(()=>document.querySelector("main").innerText.slice(0,900).replace(/\n+/g," / ")));
await go("#/reports/variance"); await shot("05-variance");
await page.evaluate(()=>scrollTo(0,500)); await page.waitForTimeout(900); await shot("05b-variance-chart");
await go("#/reports/audit"); await shot("06-audit");
const chk=page.getByRole("button",{name:/check the chain/i}).first(); await chk.scrollIntoViewIfNeeded(); await chk.click(); await page.waitForTimeout(900); await shot("07-audit-ok");
log("audit status",await page.evaluate(()=>[...document.querySelectorAll("main [role=status],main [aria-live],main output")].map(e=>e.innerText.trim()).filter(Boolean).join(" || ").slice(0,300)));
await page.getByRole("button",{name:/edit one entry/i}).first().click(); await page.waitForTimeout(500);
await chk.click(); await page.waitForTimeout(900); await shot("08-audit-broken");
log("audit status2",await page.evaluate(()=>[...document.querySelectorAll("main [role=status],main [aria-live],main output")].map(e=>e.innerText.trim()).filter(Boolean).join(" || ").slice(0,300)));
log("broken styles",await page.evaluate(()=>{const e=[...document.querySelectorAll("main *")].find(x=>/Chain broken/.test(x.textContent)&&x.children.length===0)||[...document.querySelectorAll("main p,main span,main div")].reverse().find(x=>/Chain broken/.test(x.innerText||""));if(!e)return null;const c=getComputedStyle(e);return {tag:e.tagName,cls:e.className,color:c.color,bg:c.backgroundColor,fs:c.fontSize,fw:c.fontWeight,top:Math.round(e.getBoundingClientRect().top)}}));
// how to reach website insights from here: look for links
log("links to insights on page",await page.evaluate(()=>[...document.querySelectorAll("a[href*='insights']")].map(a=>a.innerText.trim()+"@"+a.getAttribute("href")).slice(0,6)));
await go("#/insights/website"); await shot("09-website");
await page.evaluate(()=>scrollTo(0,640)); await page.waitForTimeout(900); await shot("09b-website-chart");
await go("#/insights/social"); await shot("10-social");
await page.evaluate(()=>scrollTo(0,700)); await page.waitForTimeout(900); await shot("10b-social-chart");
await page.evaluate(()=>scrollTo(0,0));
const hide=page.getByRole("button",{name:/hide amounts/i}).first();
log("hide btn count",await hide.count(), await page.evaluate(()=>{const b=[...document.querySelectorAll("header button")].map(b=>(b.innerText||b.getAttribute("aria-label")||"").trim()+":"+Math.round(b.getBoundingClientRect().width)+"x"+Math.round(b.getBoundingClientRect().height));return b.join(", ")}));
if(await hide.count()){ await hide.click(); } else { await page.locator("header button[aria-label*='mount' i]").first().click(); }
await page.waitForTimeout(900); await shot("11-hidden-social");
log("social text after hide",await page.evaluate(()=>document.querySelector("main").innerText.slice(0,500).replace(/\n+/g," / ")));
await go("#/reports/dashboard-exec"); await shot("12-hidden-exec");
await page.evaluate(()=>{const s=document.querySelector("main svg[class*='_svg_']"); s&&s.scrollIntoView({block:"center"})}); await page.waitForTimeout(1200); await shot("12b-hidden-exec-chart");
await go("#/insights/website"); await shot("13-hidden-website");
await go("#/reports/variance"); await shot("14-hidden-variance");
await page.evaluate(()=>scrollTo(0,0));
const show=page.getByRole("button",{name:/(show|hide) amounts/i}).first(); log("toggle label now",await show.innerText().catch(()=>"?")); await show.click(); await page.waitForTimeout(700); await shot("15-shown-again");
await browser.close();
