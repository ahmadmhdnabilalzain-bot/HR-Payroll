// Look frames for the treatment: node shoot.mjs  ->  docs/marketing/video/treatment/look-N-*.png (3840x2160)
import { createRequire } from "node:module"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.resolve(HERE, "../../../apps/web/package.json"))("@playwright/test");
const OUT = path.resolve(HERE, "../../../docs/marketing/video/treatment");
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--allow-file-access-from-files"] });
const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 })).newPage();
for (const [f, n] of [["E", "look-1a-footage-opening"], ["A", "look-1b-footage-late-office"], ["G", "look-1c-footage-payday"], ["B", "look-2-designed-motion"], ["C", "look-3-product-proof"], ["D", "look-4-wordmark"]]) {
  await p.goto(pathToFileURL(path.join(HERE, "frames.html")).href + "?f=" + f); await p.waitForSelector("html.ready"); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(OUT, n + ".png") }); console.log("ok", n);
}
await b.close();
