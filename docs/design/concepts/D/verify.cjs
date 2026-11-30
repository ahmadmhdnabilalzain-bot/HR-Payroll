// node verify.cjs : drives roll, pay-run sign-off flow, hidden-amount screens with motion ON; writes shots/verify-*.png and prints checks.
const { chromium } = require('playwright');
const path = require('path');
const D = __dirname, S = (n) => path.join(D, 'shots', n);
const U = (p, q = '') => 'file://' + path.join(D, p + '.html') + '?theme=light' + q;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  // 1. number roll mid-frame and end state
  await pg.goto(U('pay-run')); await pg.waitForTimeout(500);
  const cdp = await ctx.newCDPSession(pg); await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.2 });
  await pg.click('[data-fig^="933"]'); await pg.waitForTimeout(500);
  await pg.screenshot({ path: S('verify-roll-mid.png'), clip: { x: 216, y: 300, width: 800, height: 260 } });
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 }); await pg.waitForTimeout(900);
  console.log('roll end text:', (await pg.textContent('#runfig')).trim());
  // 2. sign-off flow
  const dis = await pg.getAttribute('#signoff', 'aria-disabled'); console.log('disabled before ack:', dis);
  await pg.click('#ack'); await pg.click('#signoff'); await pg.waitForTimeout(700);
  await pg.screenshot({ path: S('verify-signoff-working.png'), clip: { x: 1000, y: 540, width: 440, height: 260 } });
  console.log('state mid:', await pg.getAttribute('#signoff', 'data-state'));
  await pg.waitForTimeout(1800);
  console.log('state end:', await pg.getAttribute('#signoff', 'data-state'), '| run state:', (await pg.textContent('#runstate')).trim());
  await pg.screenshot({ path: S('verify-signoff-done.png'), clip: { x: 216, y: 56, width: 1224, height: 330 } });
  // 3. hidden amounts on the screens that leaked before
  const hid = [['command-surface-open', 1440, 900], ['home-hr', 1440, 900, '&open=drawer:why'], ['pay-run', 1440, 900], ['people-workspace', 1440, 900]];
  for (const [p, w, h, extra] of hid) {
    const q = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' }); const x = await q.newPage();
    await x.goto(U(p, '&hide=1' + (extra || ''))); await x.waitForTimeout(400);
    const leaks = await x.evaluate(() => { const t = document.body.innerText; return (t.match(/\d{1,3}(,\d{3})+\.\d\d|\b\d+,\d{3}\b/g) || []).join(' '); });
    console.log('hidden', p, 'visible figures:', leaks || 'none');
    await x.screenshot({ path: S(`${p}-1440-light-hidden-check.png`) }); await q.close();
  }
  // 4. keyboard: switch focusable, skip check of tab target size
  await pg.goto(U('buttons-and-motion-sheet')); await pg.waitForTimeout(300);
  console.log('switch tabindex:', await pg.getAttribute('#rm', 'tabindex'));
  console.log('errors:', errs.join(' | ') || 'none');
  await b.close();
})();
