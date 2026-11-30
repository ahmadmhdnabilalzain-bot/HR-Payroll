// Usage: node render.cjs  (from repo root). Renders build/*.html to the three PDFs and reports overflow and small text.
const path = require('path');
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const D = __dirname;
const jobs = [['why', 'MubinFlow-Why-MubinFlow.pdf'], ['compare', 'MubinFlow-Comparison.pdf'], ['features', 'MubinFlow-Features.pdf'],
  ['tech', 'MubinFlow-Technical-Brief.pdf'], ['reasons', 'MubinFlow-30-Reasons.pdf'], ['wycd', 'MubinFlow-What-You-Can-Do.pdf']];
const only = process.argv[2];
(async () => {
  const b = await chromium.launch();
  for (const [n, out] of jobs) {
    if (only && only !== n) continue;
    const pg = await b.newPage();
    await pg.emulateMedia({ media: 'print' });
    await pg.goto('file://' + path.join(D, 'build', n + '.html'));
    await pg.evaluate(() => document.fonts.ready);
    const info = await pg.evaluate(() => [...document.querySelectorAll('.page')].map((p, i) => {
      const f = p.querySelector('.foot').getBoundingClientRect(); const kids = [...p.children]; const last = kids[kids.length - 2].getBoundingClientRect();
      return { i: i + 1, overflow: p.scrollHeight > p.clientHeight, gap: Math.round(f.top - last.bottom), footBottom: Math.round(f.bottom - p.getBoundingClientRect().top) };
    }));
    const sizes = await pg.evaluate(() => { const s = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { const e = w.currentNode.parentElement; if (w.currentNode.textContent.trim()) s.add(parseFloat(getComputedStyle(e).fontSize)); } return [...s].sort((a, b) => a - b); });
    console.log(n, JSON.stringify(info), 'font px', JSON.stringify(sizes));
    await pg.pdf({ path: path.join(D, '..', out), width: '794px', height: '1123px', printBackground: true, preferCSSPageSize: false, tagged: true });
    await pg.close();
  }
  await b.close();
})();
