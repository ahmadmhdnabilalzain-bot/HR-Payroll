import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const T="../../docs/ux-review/tools";
const vp=process.argv[2]||"desktop"; const dims={desktop:[1440,900],phone:[390,844]}[vp];
const routes=["#/",...JSON.parse(readFileSync(T+"/routes-by-group.json","utf8")).insights];
const state=JSON.parse(readFileSync(T+"/state-signed.json","utf8"));
const browser=await chromium.launch({args:["--disable-dev-shm-usage"]});
const ctx=await browser.newContext({viewport:{width:dims[0],height:dims[1]},deviceScaleFactor:1,isMobile:vp==="phone",hasTouch:vp==="phone"});
await ctx.addInitScript(([r,st])=>{try{localStorage.setItem("opening","seen");if(!sessionStorage.getItem("__ux_seeded")){localStorage.setItem("signedIn",r);for(const [k,v] of Object.entries(st))sessionStorage.setItem(k,v);sessionStorage.setItem("__ux_seeded","1");}}catch{}},["gm",state]);
const page=await ctx.newPage(); await page.goto("http://localhost:4317/"); await page.waitForSelector("main");
const out=[];
for(const r of routes){
  await page.evaluate(h=>{location.hash=h},r); await page.waitForTimeout(650);
  const m=await page.evaluate(()=>{
    const main=document.querySelector("main"); if(!main) return {};
    const cls=el=>typeof el.className==="string"?el.className:(el.className&&el.className.baseVal)||"";
    const svgs=[...main.querySelectorAll("svg")].map(s=>{const b=s.getBoundingClientRect();return {w:Math.round(b.width),h:Math.round(b.height),c:cls(s).slice(0,50),
      fills:[...new Set([...s.querySelectorAll("rect,path,circle,line,polyline")].flatMap(e=>{const cs=getComputedStyle(e);return [cs.fill,cs.stroke]}).filter(v=>v&&v!=="none"))].slice(0,8),
      text:[...new Set([...s.querySelectorAll("text")].map(t=>getComputedStyle(t).fontSize))], ntext:s.querySelectorAll("text").length, right:Math.round(b.right)}}).filter(s=>s.w>=60&&s.h>=24);
    const bars=[...main.querySelectorAll("[class*='bar' i],[class*='track' i],[class*='meter' i],[class*='fill' i],[class*='spark' i],[class*='funnel' i],[class*='chart' i],progress,meter")]
      .filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0});
    const bc={}; for(const e of bars){const k=(e.tagName.toLowerCase()+"."+cls(e).split(/\s+/)[0]); const cs=getComputedStyle(e); const b=e.getBoundingClientRect(); if(!bc[k]) bc[k]={n:0,h:Math.round(b.height),bg:cs.backgroundColor,fill:cs.fill,rad:cs.borderTopLeftRadius}; bc[k].n++;}
    const tabs=[...document.querySelectorAll("main [role=tablist], main ul[class*='tabs'], main nav")].map(t=>({c:cls(t).slice(0,30),n:t.querySelectorAll("a,button").length,sw:t.scrollWidth,cw:t.clientWidth,top:Math.round(t.getBoundingClientRect().top),
      a:(()=>{const a=t.querySelector("a,button"); if(!a) return null; const cs=getComputedStyle(a); return {fs:cs.fontSize,h:Math.round(a.getBoundingClientRect().height),pad:cs.paddingLeft}})()}));
    // colours used in main (bg/text) that are chromatic
    const chroma={}; for(const e of main.querySelectorAll("*")){const cs=getComputedStyle(e); const b=e.getBoundingClientRect(); if(b.width<4||b.height<4) continue; for(const p of ["backgroundColor","color","fill","borderTopColor"]){const v=cs[p]; const mm=/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/.exec(v||""); if(!mm) continue; if(mm[4]==="0") continue; const [R,G,B]=[+mm[1],+mm[2],+mm[3]]; const mx=Math.max(R,G,B),mn=Math.min(R,G,B); if(mx-mn>40){ if(p==="borderTopColor"&&cs.borderTopWidth==="0px") continue; if(p==="fill"&&!(e instanceof SVGElement)) continue; chroma[p[0]+":"+R+","+G+","+B]=(chroma[p[0]+":"+R+","+G+","+B]||0)+1;}}}
    const h2=[...main.querySelectorAll("h2")].filter(e=>e.getBoundingClientRect().width>1&&!/hidden/.test(cls(e))).map(e=>getComputedStyle(e).fontSize+"/"+getComputedStyle(e).fontWeight);
    const lead=main.querySelector("h1")?.parentElement; 
    const mainKids=[...main.children].map(c=>c.tagName.toLowerCase()+"."+cls(c).split(/\s+/)[0]).slice(0,6);
    const h1=main.querySelector("h1"); let chain=[]; let p=h1; for(let i=0;i<4&&p&&p!==main;i++){chain.push(p.tagName.toLowerCase()+"."+cls(p).split(/\s+/)[0]);p=p.parentElement}
    return {svgs,bc,tabs,chroma,h2:[...new Set(h2)],mainKids,chain,canvas:main.querySelectorAll("canvas").length,tables:main.querySelectorAll("table").length};
  });
  out.push({route:r,...m});
}
writeFileSync(T+"/tmp-insights/scan-"+vp+".json",JSON.stringify(out,null,1)); await browser.close();
