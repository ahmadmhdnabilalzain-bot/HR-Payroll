import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const T="../../docs/ux-review/tools";
const state=JSON.parse(readFileSync(T+"/state-signed.json","utf8"));
const browser=await chromium.launch({args:["--disable-dev-shm-usage"]});
const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
await ctx.addInitScript(([r,st])=>{try{localStorage.setItem("opening","seen");if(!sessionStorage.getItem("__ux_seeded")){localStorage.setItem("signedIn",r);for(const [k,v] of Object.entries(st))sessionStorage.setItem(k,v);sessionStorage.setItem("__ux_seeded","1");}}catch{}},["gm",state]);
const page=await ctx.newPage(); await page.goto("http://localhost:4317/"); await page.waitForSelector("main");
for(const r of ["#/","#/reports/dashboard-exec","#/reports/summary","#/insights/website","#/insights/social","#/intel/pulse","#/intel-pay/liability","#/desk/cashflow","#/desk/midday","#/intel/fraud","#/intel/bus-factor","#/intel/equity","#/benchmarks","#/desk/week","#/reports/statutory","#/reports/overtime"]){
 await page.evaluate(x=>{location.hash=x},r); await page.waitForTimeout(r.includes("overtime")?2600:800);
 const m=await page.evaluate(()=>{const main=document.querySelector("main");const seen={};for(const el of main.querySelectorAll("section,article,li,div,form,figure,p")){const s=getComputedStyle(el);const b=el.getBoundingClientRect();if(b.width<160||b.height<50)continue;if(s.borderTopWidth==="0px"&&s.backgroundColor==="rgba(0, 0, 0, 0)")continue;if(s.borderTopLeftRadius==="0px")continue;const k=`bg ${s.backgroundColor} | border ${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor} | r ${s.borderTopLeftRadius} | pad ${s.paddingTop} ${s.paddingLeft} | shadow ${s.boxShadow==="none"?"none":"yes"}`;seen[k]=(seen[k]||0)+1}
  const h1=main.querySelector("h1");const st=h1&&h1.parentElement.querySelector("span,p");const hdrBtns=h1?[...h1.closest("header").querySelectorAll("a,button")].map(b=>{const c=getComputedStyle(b);return (b.innerText.trim()||b.getAttribute("aria-label")||"").slice(0,22)+"["+c.backgroundColor.replace(/\s/g,"")+","+c.textDecorationLine+","+Math.round(b.getBoundingClientRect().height)+"]"}):[];
  const lede=h1&&h1.closest("header").querySelector("p");const sel=[...main.querySelectorAll("select")].length;
  const txtOp=[...main.querySelectorAll("svg text")].slice(0,4).map(t=>getComputedStyle(t).opacity+"/"+getComputedStyle(t).fill).join(" ");
  return {cards:seen,status:st&&(st.innerText.trim()+" "+getComputedStyle(st).color+" "+getComputedStyle(st).fontSize),hdrBtns,lede:lede&&getComputedStyle(lede).fontSize+"/"+getComputedStyle(lede).color+" w"+Math.round(lede.getBoundingClientRect().width),nativeSelects:sel,txtOp}});
 console.log(r,JSON.stringify(m,null,0));
}
await browser.close();
