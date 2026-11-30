// node shoot.cjs [filter]   (run under: flock /tmp/claude-0/heavy.lock node shoot.cjs)
// Writes shots/*.png at deviceScaleFactor 1. Reports console errors and horizontal scroll.
const { chromium } = require('playwright');
const path = require('path');
const D = __dirname;
const jobs = [];
const desk = ['home-hr', 'pay-run', 'people-workspace', 'command-surface-open', 'section-index-open', 'buttons-and-motion-sheet', 'loading-and-empty-states', 'home-hr-rtl'];
for (const p of desk) for (const t of ['light', 'dark']) jobs.push({ p, w: 1440, h: 900, t });
for (const t of ['light', 'dark']) jobs.push({ p: 'home-employee', w: 360, h: 780, t });
for (const p of desk.filter((x) => x !== 'home-employee')) for (const t of ['light', 'dark']) jobs.push({ p, w: 360, h: 780, t });
for (const t of ['sunlit', 'oled']) jobs.push({ p: 'home-hr', w: 1440, h: 900, t });
jobs.push({ p: 'home-hr', w: 1440, h: 900, t: 'light', q: '&hide=1', tag: 'hidden' });
jobs.push({ p: 'home-hr', w: 1440, h: 900, t: 'light', q: '&open=drawer:why', tag: 'why-drawer', full: false });
jobs.push({ p: 'people-workspace', w: 1440, h: 900, t: 'light', q: '&open=drawer:hist', tag: 'history-drawer', full: false });
jobs.push({ p: 'people-workspace', w: 1440, h: 900, t: 'light', q: '&rail=folded', tag: 'rail-folded', full: false });
jobs.push({ p: 'people-workspace', w: 1440, h: 900, t: 'dark', q: '&density=compact', tag: 'compact', full: false });
jobs.push({ p: 'home-hr', w: 1440, h: 900, t: 'light', hover: '.rows li', tag: 'row-hover' });
const filter = process.argv[2];
(async () => {
  const b = await chromium.launch();
  try {
    for (const j of jobs) {
      const name = `${j.p}-${j.w}-${j.t}${j.tag ? '-' + j.tag : ''}.png`;
      if (filter && !name.includes(filter)) continue;
      const ctx = await b.newContext({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      const pg = await ctx.newPage(); const errs = [];
      pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
      await pg.goto('file://' + path.join(D, j.p + '.html') + '?theme=' + j.t + (j.q || ''));
      await pg.waitForTimeout(350);
      const overlay = /command-surface|section-index/.test(j.p) || /drawer/.test(j.q || '');
      if (j.full !== false && !overlay) { const H = await pg.evaluate(() => document.documentElement.scrollHeight); await pg.setViewportSize({ width: j.w, height: Math.max(j.h, H) }); await pg.waitForTimeout(150); }
      if (j.hover) { await pg.hover(j.hover); await pg.waitForTimeout(260); }
      await pg.screenshot({ path: path.join(D, 'shots', name) });
      const ov = await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      console.log(name, ov ? 'HSCROLL' : 'ok', errs.length ? 'ERR ' + errs.join(' | ') : '');
      await ctx.close();
    }
  } finally { await b.close(); }
})();
