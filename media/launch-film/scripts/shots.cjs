// Re-shoot the two real product pages used in S15 at high resolution.
// Run: node scripts/shots.cjs   (needs the playwright package that concept D's shoot.cjs uses)
const path = require("path");
const { createRequire } = require("module");
const D = process.env.CONCEPT_D || "/tmp/claude-0/ui/concepts/D";
const { chromium } = createRequire(path.join(D, "shoot.cjs"))("playwright");
const OUT = path.join(__dirname, "..", "public", "shots");
require("fs").mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  try {
    // Arabic, right-to-left Home, desktop width
    let ctx = await b.newContext({ viewport: { width: 1440, height: 1232 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
    let pg = await ctx.newPage();
    await pg.goto("file://" + path.join(D, "home-hr-rtl.html") + "?theme=light");
    await pg.waitForTimeout(500);
    await pg.screenshot({ path: path.join(OUT, "home-rtl-2x.png"), clip: { x: 0, y: 0, width: 1440, height: 900 } });
    await ctx.close();
    // Phone width Home (the 360 px layout of the web product)
    ctx = await b.newContext({ viewport: { width: 360, height: 2000 }, deviceScaleFactor: 3, reducedMotion: "reduce" });
    pg = await ctx.newPage();
    await pg.goto("file://" + path.join(D, "home-hr.html") + "?theme=light");
    await pg.waitForTimeout(500);
    await pg.screenshot({ path: path.join(OUT, "home-phone-3x.png"), clip: { x: 0, y: 0, width: 360, height: 1500 } });
    await ctx.close();
  } finally { await b.close(); }
})();
