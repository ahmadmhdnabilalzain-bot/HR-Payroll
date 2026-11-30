import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const T="../../docs/ux-review/tools", O="../../docs/ux-review/shots/insights";
const state=JSON.parse(readFileSync(T+"/state-signed.json","utf8"));
const browser=await chromium.launch({args:["--disable-dev-shm-usage"]});
async function run(vp,dims){
const ctx=await browser.newContext({viewport:{width:dims[0],height:dims[1]},deviceScaleFactor:1,isMobile:vp==="phone",hasTouch:vp==="phone"});
await ctx.addInitScript(([r,st])=>{try{localStorage.setItem("opening","seen");if(!sessionStorage.getItem("__ux_seeded")){localStorage.setItem("signedIn",r);for(const [k,v] of Object.entries(st))sessionStorage.setItem(k,v);sessionStorage.setItem("__ux_seeded","1");}}catch{}},["gm",state]);
const page=await ctx.newPage();
const go=async h=>{await page.evaluate(x=>{location.hash=x},h);await page.waitForTimeout(900);};
await page.goto("http://localhost:4317/"); await page.waitForSelector("main");
const log=(...a)=>console.log(vp,...a);
// index
await go("#/reports");
log("index groups",await page.evaluate(()=>{const m=document.querySelector("main");const hs=[...m.querySelectorAll("h2,h3")].filter(h=>h.getBoundingClientRect().width>1);return hs.map(h=>{let n=h.nextElementSibling;let c=0;while(n&&!/^H[23]$/.test(n.tagName)){c+=n.querySelectorAll("a").length;n=n.nextElementSibling}return h.innerText.trim()+":"+c+" fs"+getComputedStyle(h).fontSize}).join(" | ")}));
log("index card",await page.evaluate(()=>{const a=[...document.querySelectorAll("main a")].find(a=>/Payroll summary/.test(a.innerText)&&a.getBoundingClientRect().height>50);const c=getComputedStyle(a);const r=a.getBoundingClientRect();const t=a.querySelector("*");return {w:Math.round(r.width),h:Math.round(r.height),pad:c.padding,rad:c.borderRadius,bg:c.backgroundColor,titleFs:[...a.querySelectorAll("*")].map(e=>getComputedStyle(e).fontSize+"/"+getComputedStyle(e).fontWeight).slice(0,4), trunc:[...document.querySelectorAll("main a *")].filter(e=>e.children.length===0&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).textOverflow==="ellipsis").length, total:[...document.querySelectorAll("main a")].filter(a=>a.getBoundingClientRect().height>50).length}}));
// tab strip
log("tabstrip",await page.evaluate(()=>{const u=document.querySelector("main ul[class*='_tabs_']");const w=u.parentElement;const c=getComputedStyle(u);const act=u.querySelector("[aria-current],[aria-selected=true]");const cs=act&&getComputedStyle(act);return {n:u.children.length,sw:u.scrollWidth,cw:u.clientWidth,scrollLeft:u.scrollLeft,mask:c.maskImage||c.webkitMaskImage,scrollbar:c.scrollbarWidth,btns:[...w.querySelectorAll("button")].map(b=>b.getAttribute("aria-label")||b.innerText).slice(0,4),activeLeft:act&&Math.round(act.getBoundingClientRect().left),activeBg:cs&&cs.backgroundColor,activeRad:cs&&cs.borderRadius,h:act&&Math.round(act.getBoundingClientRect().height),wrapPos:getComputedStyle(w).position}}));
// charts rendered text size
for(const r of ["#/insights/website","#/reports/overtime","#/reports/variance","#/reports/trend","#/reports/dashboard-exec"]){
 await go(r); await page.evaluate(()=>{const s=[...document.querySelectorAll("main svg")].find(s=>s.getBoundingClientRect().width>300); s&&s.scrollIntoView({block:"center"})}); await page.waitForTimeout(1300);
 log(r,await page.evaluate(()=>{const s=[...document.querySelectorAll("main svg")].find(s=>s.getBoundingClientRect().width>300); if(!s) return "no svg"; const b=s.getBoundingClientRect(); const vb=s.getAttribute("viewBox"); const ts=[...s.querySelectorAll("text")]; const rects=[...s.querySelectorAll("rect")].map(r=>r.getBoundingClientRect()).filter(r=>r.height>3); return {w:Math.round(b.width),h:Math.round(b.height),vb,par:s.getAttribute("preserveAspectRatio"),right:Math.round(b.right),vw:innerWidth,textH:[...new Set(ts.map(t=>Math.round(t.getBoundingClientRect().height)))],css:[...new Set(ts.map(t=>getComputedStyle(t).fontSize))],labels:ts.map(t=>t.textContent).slice(0,24).join("|"),barW:[...new Set(rects.map(r=>Math.round(r.width)))].slice(0,5),rx:[...new Set([...s.querySelectorAll("rect")].map(r=>r.getAttribute("rx")))],lines:s.querySelectorAll("line").length, overlapping:(()=>{const bs=ts.map(t=>t.getBoundingClientRect());let n=0;for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const a=bs[i],c=bs[j];if(a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1)n++}return n})()}}));
 if(vp==="phone") await page.screenshot({path:`${O}/chart-${r.replace(/[^a-z]+/g,"-").replace(/^-/,"")}--gm-phone.jpg`,type:"jpeg",quality:58});
}
// KPI tiles on three dashboards
for(const r of ["#/","#/reports/dashboard-exec","#/reports/dashboard-hr","#/insights/website","#/insights/social","#/reports/board-pack","#/reports/owner-brief","#/intel-pay/liability","#/desk/cashflow","#/reports/headcount"]){
 await go(r);
 log("TILES",r,await page.evaluate(()=>{const m=document.querySelector("main");const out=[];const seen=new Set();for(const e of m.querySelectorAll("*")){if(e.children.length)continue;const t=(e.textContent||"").trim();if(!/^[−+-]?[\d,.]+%?k?$/.test(t))continue;const cs=getComputedStyle(e);const fs=parseFloat(cs.fontSize);if(fs<17)continue;let card=e;for(let i=0;i<6&&card.parentElement;i++){card=card.parentElement;const c=getComputedStyle(card);if(c.backgroundColor!=="rgba(0, 0, 0, 0)"||c.borderTopWidth!=="0px")break}const cc=getComputedStyle(card);const b=card.getBoundingClientRect();const k=[fs,cs.fontWeight,cc.padding,cc.borderRadius,cc.backgroundColor,cc.borderTopWidth,Math.round(b.width)+"x"+Math.round(b.height)].join(" ; ");if(!seen.has(k)){seen.add(k);out.push(t.slice(0,10)+" => "+k)}}return out.slice(0,6)}));
}
// print test on exec
if(vp==="desktop"){ await go("#/reports/dashboard-exec"); await page.emulateMedia({media:"print"}); await page.waitForTimeout(800);
 log("print bars",await page.evaluate(()=>[...document.querySelectorAll("main svg[class*='_svg_'] rect")].map(r=>Math.round(r.getBoundingClientRect().height)).join(","), ), "labels opacity", await page.evaluate(()=>[...document.querySelectorAll("main svg[class*='_svg_'] text")].slice(0,3).map(t=>getComputedStyle(t).opacity).join(",")), "hbar fills", await page.evaluate(()=>[...document.querySelectorAll("main [class*='hbarFill']")].slice(0,4).map(f=>Math.round(f.getBoundingClientRect().width)).join(",")));
 await page.screenshot({path:`${O}/print-exec--gm-desktop.jpg`,type:"jpeg",quality:50,fullPage:true}); await page.emulateMedia({media:"screen"});
 // reduced motion check
}
await ctx.close();}
await run("desktop",[1440,900]); await run("phone",[390,844]);
await browser.close();
