// Build: flock /tmp/claude-0/media.lock nice -n 19 node docs/marketing/src/build.cjs
// Renders page.html to ../MubinFlow-vs-Bayzat-Keka.pdf (A4) and checks no page overflows.
const path = require('path');
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const D = __dirname;
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  await pg.goto('file://' + path.join(D, 'page.html'));
  await pg.evaluate(() => document.fonts.ready);
  const over = await pg.evaluate(() => [...document.querySelectorAll('.page')].map((p) => {
    const kids = [...p.children]; const last = kids[kids.length - 1].getBoundingClientRect().bottom;
    const lastContent = kids[kids.length - 2].getBoundingClientRect().bottom;
    return { id: p.id, scroll: p.scrollHeight, client: p.clientHeight, contentBottom: Math.round(lastContent), footBottom: Math.round(last), pageBottom: Math.round(p.getBoundingClientRect().bottom) };
  }));
  console.log(JSON.stringify(over));
  const bad = over.filter((o) => o.scroll > o.client);
  if (bad.length) { console.error('OVERFLOW', JSON.stringify(bad)); process.exitCode = 1; }
  await pg.pdf({ path: path.join(D, '..', 'MubinFlow-vs-Bayzat-Keka.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await b.close();
})();
