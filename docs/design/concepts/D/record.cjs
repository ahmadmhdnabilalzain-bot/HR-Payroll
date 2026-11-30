// node record.cjs   (run under flock). Writes video/*.webm, each under 12 s. Motion enabled, deviceScaleFactor 1.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const D = __dirname, V = path.join(D, 'video');
const CURSOR = `(function(){var d=document.createElement('div');d.style.cssText='position:fixed;z-index:99999;width:14px;height:14px;border:2px solid #fff;background:#000;border-radius:50%;pointer-events:none;left:-20px;top:-20px;transform:translate(-50%,-50%);box-shadow:0 0 0 1px #000';
document.addEventListener('DOMContentLoaded',function(){document.body.appendChild(d)});document.addEventListener('mousemove',function(e){d.style.left=e.clientX+'px';d.style.top=e.clientY+'px'},true);
document.addEventListener('mousedown',function(){d.style.transform='translate(-50%,-50%) scale(.7)'},true);document.addEventListener('mouseup',function(){d.style.transform='translate(-50%,-50%)'},true);})();`;
async function clip(name, url, run) {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, recordVideo: { dir: V, size: { width: 1280, height: 720 } } });
  await ctx.addInitScript(CURSOR);
  const pg = await ctx.newPage();
  await pg.goto('file://' + path.join(D, url));
  await pg.waitForTimeout(700);
  await run(pg);
  const vp = pg.video(); await ctx.close(); await vp.saveAs(path.join(V, name + '.webm')); await vp.delete(); await b.close();
  console.log(name, (fs.statSync(path.join(V, name + '.webm')).size / 1024).toFixed(0) + ' KB');
}
const mv = (pg, x, y, s = 14) => pg.mouse.move(x, y, { steps: s });
(async () => {
  await clip('1-button-hover-press-loading', 'buttons-and-motion-sheet.html?theme=light', async (pg) => {
    const p = pg.locator('button.btn-primary[data-working]').first(); const bb = await p.boundingBox();
    await mv(pg, bb.x + 40, bb.y + 20, 20); await pg.waitForTimeout(900);          // hover
    await pg.mouse.down(); await pg.waitForTimeout(350); await pg.mouse.up();      // press + click -> working -> done
    await pg.waitForTimeout(3200);
    const s = pg.locator('button.btn-secondary[data-working]').first(); const sb = await s.boundingBox();
    await mv(pg, sb.x + 30, sb.y + 16, 25); await pg.waitForTimeout(700); await pg.mouse.click(sb.x + 30, sb.y + 16); await pg.waitForTimeout(2600);
    const r = pg.locator('.rows li').first(); await r.scrollIntoViewIfNeeded(); const rb = await r.boundingBox(); await mv(pg, rb.x + 200, rb.y + 25, 20); await pg.waitForTimeout(900);
  });
  await clip('2-command-surface', 'home-hr.html?theme=light', async (pg) => {
    await pg.mouse.move(400, 28, { steps: 15 }); await pg.waitForTimeout(500); await pg.mouse.click(400, 28); await pg.waitForTimeout(900);
    await pg.keyboard.type('overtime in oct', { delay: 90 }); await pg.waitForTimeout(900);
    await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(500); await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(900);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(700);
  });
  await clip('3-tab-open-drawer-slide', 'people-workspace.html?theme=light', async (pg) => {
    const row = pg.locator('#ppl li').nth(1); const b = await row.boundingBox(); await mv(pg, b.x + 150, b.y + 25, 15); await pg.waitForTimeout(600); await pg.mouse.click(b.x + 150, b.y + 25); await pg.waitForTimeout(1100);
    const h = pg.locator('[data-drawer="hist"]').first(); const hb = await h.boundingBox(); await mv(pg, hb.x + 15, hb.y + 15, 20); await pg.waitForTimeout(500); await pg.mouse.click(hb.x + 15, hb.y + 15); await pg.waitForTimeout(1500);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(900);
    const v = pg.locator('.views button').nth(1); const vb = await v.boundingBox(); await mv(pg, vb.x + 20, vb.y + 10, 15); await pg.mouse.click(vb.x + 20, vb.y + 10); await pg.waitForTimeout(1200);
  });
  await clip('4-rail-fold', 'home-hr.html?theme=light', async (pg) => {
    const f = pg.locator('#foldbtn'); const b = await f.boundingBox(); await mv(pg, b.x + 40, b.y + 18, 20); await pg.waitForTimeout(500); await pg.mouse.click(b.x + 40, b.y + 18); await pg.waitForTimeout(1500);
    const f2 = await f.boundingBox(); await mv(pg, f2.x + 20, f2.y + 18, 10); await pg.waitForTimeout(500); await pg.mouse.click(f2.x + 20, f2.y + 18); await pg.waitForTimeout(1500);
    const pe = pg.locator('.rail-item .rl').nth(2); const pb = await pe.boundingBox(); await mv(pg, pb.x + 60, pb.y + 20, 15); await pg.waitForTimeout(900);
  });
})();
