import { chromium } from '@playwright/test';
const out = process.argv[2];
const routes = process.argv.slice(3);
const b = await chromium.launch();
const ctx = await b.newContext({ viewport:{width:1440,height:900},
  storageState:{cookies:[],origins:[{origin:'http://localhost:4173',localStorage:[{name:'opening',value:'seen'},{name:'signedIn',value:'hr'}]}]}});
const p = await ctx.newPage();
for (const r of routes) {
  await p.goto('http://localhost:4173/#/'+r); await p.reload(); await p.waitForTimeout(1300);
  const h = await p.evaluate(()=>document.querySelector('h1')?.textContent ?? '');
  console.log(r, '|', h);
  await p.screenshot({path:`${out}/${r.replace(/\//g,'_')}.png`});
}
await b.close();
