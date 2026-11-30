import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
const files=[];(function w(d){for(const f of readdirSync(d)){const p=join(d,f);statSync(p).isDirectory()?w(p):p.endsWith(".css")&&files.push(p);}})("src");
const decl=/(^|[;{\s])(transition|animation)(-duration|-timing-function|-property|-delay)?\s*:\s*([^;}]+)[;}]/g;
const out={trans:[],anim:[]};const durs={},eases={},props={};let hardDur=[],hardEase=[],layout=[];
const LAYOUT=/\b(width|height|top|left|right|bottom|margin[\w-]*|padding[\w-]*|inline-size|block-size|max-height|max-width|min-height|max-block-size|max-inline-size|inset[\w-]*|box-shadow|filter|backdrop-filter|font-size|letter-spacing|border-width|grid-template[\w-]*|gap|flex-basis|flex-grow|clip-path|stroke-dashoffset|stroke-dasharray|background-position|background-size|outline-offset)\b/;
for(const f of files){const raw=readFileSync(f,"utf8");const src=raw.replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\n]/g," "));let m;
 while((m=decl.exec(src))){const line=src.slice(0,m.index+m[1].length).split("\n").length;const kind=m[2],sub=m[3]||"",val=m[4].replace(/\s+/g," ").trim();
  if(val==="none"||val==="inherit")continue;
  const e={f,line,kind,sub,val};out[kind==="transition"?"trans":"anim"].push(e);
  // durations: literal
  const lit=[...val.replace(/var\([^()]*(\([^()]*\)[^()]*)*\)/g,x=>{const t=x.match(/var\((--[\w-]+)/)[1];if(/dur|spring|route|stagger/.test(t)){durs[t]=(durs[t]||0)+1}else if(/ease/.test(t)){eases[t]=(eases[t]||0)+1}else{durs["VAR:"+t]=(durs["VAR:"+t]||0)+1};return " ";}).matchAll(/(\d*\.?\d+)(ms|s)\b/g)].map(x=>x[0]);
  const stripped=val.replace(/var\([^()]*(\([^()]*\)[^()]*)*\)/g," ");
  if(sub===""||sub==="-duration"||sub==="-delay"){for(const d of lit){durs["LIT:"+d]=(durs["LIT:"+d]||0)+1;hardDur.push({...e,d});}}
  const em=[...stripped.matchAll(/cubic-bezier\([^)]*\)|\b(linear|ease-in-out|ease-in|ease-out|ease|step-end|step-start)\b|steps\([^)]*\)|linear\([^)]*\)/g)].map(x=>x[0].replace(/\s/g,""));
  for(const x of em){eases["LIT:"+x]=(eases["LIT:"+x]||0)+1;hardEase.push({...e,x});}
  if(kind==="transition"&&(sub===""||sub==="-property")){for(const part of val.split(/,(?![^(]*\))/)){const p=part.trim().split(/\s+/)[0];props[p]=(props[p]||0)+1;if(LAYOUT.test(p)||p==="all")layout.push({...e,p});}}
 }}
const sortO=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]);
console.log("FILES",files.length,"transition decls",out.trans.length,"animation decls",out.anim.length);
console.log("\nDURATIONS",JSON.stringify(sortO(durs)));
console.log("\nEASES",JSON.stringify(sortO(eases)));
console.log("\nPROPS",JSON.stringify(sortO(props)));
console.log("\nHARD DUR count",hardDur.length);for(const h of hardDur)console.log(` ${h.f}:${h.line} ${h.kind}${h.sub}: ${h.val}`);
console.log("\nHARD EASE count",hardEase.length);for(const h of hardEase)console.log(` ${h.f}:${h.line} ${h.x} | ${h.val.slice(0,90)}`);
console.log("\nLAYOUT PROPS count",layout.length);for(const h of layout)console.log(` ${h.f}:${h.line} ${h.p} | ${h.val.slice(0,100)}`);
