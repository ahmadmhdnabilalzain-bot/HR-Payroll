// Usage (repo root): PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node docs/marketing/internal/render_guide.cjs
const path = require('path');
const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  await pg.emulateMedia({ media: 'print' });
  await pg.goto('file://' + path.join(__dirname, 'build', 'guide.html'));
  const info = await pg.evaluate(() => [...document.querySelectorAll('.pg')].map((p, i) => ({ i: i + 1, overflow: p.scrollHeight > p.clientHeight })));
  console.log(JSON.stringify(info));
  await pg.pdf({ path: path.join(__dirname, 'Salesman-Demo-Guide.pdf'), width: '794px', height: '1123px', printBackground: true });
  await b.close();
})();
