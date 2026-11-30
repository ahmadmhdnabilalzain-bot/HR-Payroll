// Harvest the real product's chrome so the video-only screens sit inside MubinFlow's own shell, fonts and stylesheet.
//   node screens/tools/harvest.mjs            (app built and served: BASE defaults to http://localhost:4190)
// Writes:
//   screens/shared/app.css        the built stylesheet (snapshot), font urls rewritten to ./fonts/
//   screens/shared/fonts/*.woff2  the fonts the stylesheet names
//   screens/shared/shell-<role>.js  window.MF_SHELL[role] = { htmlAttrs, body } : the real shell DOM with an empty #mf-slot in <main>
//   screens/shared/ref/<name>.html  the real <main> markup of product pages, as a component reference (real class names)
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.resolve(HERE, "../../../../apps/web");
const SHARED = path.resolve(HERE, "../shared");
const req = createRequire(path.join(WEB, "package.json"));
const { chromium } = req("@playwright/test");
const BASE = process.env.BASE ?? "http://localhost:4190";

// 1. stylesheet and fonts
let css = "";
for (const f of fs.readdirSync(path.join(WEB, "dist/assets")).filter((f) => f.endsWith(".css")).sort()) css += fs.readFileSync(path.join(WEB, "dist/assets", f), "utf8") + "\n";
css = css.replace(/url\(\/assets\/([^)]+)\)/g, (m, f) => {
  if (f.endsWith(".woff2") && fs.existsSync(path.join(WEB, "dist/assets", f))) fs.copyFileSync(path.join(WEB, "dist/assets", f), path.join(SHARED, "fonts", f));
  return `url(./fonts/${f})`;
});
css = css.replace(/@media\s*\(min-width:\s*1680px\)\s*\{\s*html\s*\{\s*zoom:\s*1\.2;?\s*\}\s*\}/g, "");
fs.writeFileSync(path.join(SHARED, "app.css"), css);

const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--hide-scrollbars"] });
const open = async (role, route) => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-GB", timezoneId: "Asia/Dubai", reducedMotion: "reduce" });
  await ctx.addInitScript((r) => { localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", r); }, role);
  const p = await ctx.newPage();
  await p.goto(BASE + "/" + route, { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
  return { ctx, p };
};

// 2. shells
for (const role of ["hr", "gm", "employee"]) {
  const { ctx, p } = await open(role, "");
  const shell = await p.evaluate(() => {
    document.querySelectorAll("script, link[rel=modulepreload], [role=status], [role=progressbar]").forEach((e) => e.remove());
    const main = document.querySelector("main");
    main.innerHTML = '<div id="mf-slot"></div>';
    const attrs = {}; for (const a of document.documentElement.attributes) attrs[a.name] = a.value;
    return { htmlAttrs: attrs, bodyClass: document.body.className, body: document.body.innerHTML };
  });
  fs.writeFileSync(path.join(SHARED, `shell-${role}.js`), `(window.MF_SHELL = window.MF_SHELL || {})[${JSON.stringify(role)}] = ${JSON.stringify(shell)};\n`);
  console.log("shell", role, shell.body.length);
  await ctx.close();
}

// 3. reference markup of real pages
const SHOTS = JSON.parse(fs.readFileSync(path.resolve(HERE, "../../capture/shots.json"), "utf8"));
const EXTRA = [
  { name: "pro-cases", role: "hr", route: "#/people/papers/pro" },
  { name: "my-tasks", role: "hr", route: "#/me/tasks" },
  { name: "messages", role: "hr", route: "#/messages" },
  { name: "appraisals", role: "hr", route: "#/people/growth/appraisals" },
  { name: "engagement", role: "hr", route: "#/people/growth/engagement" },
  { name: "reports", role: "gm", route: "#/reports" },
  { name: "schedule", role: "hr", route: "#/me/schedule" },
];
for (const s of [...SHOTS, ...EXTRA]) {
  if ((s.vp && s.vp[0] < 1000) || s.lang) continue;
  const { ctx, p } = await open(s.role, s.route ?? "");
  try {
    for (const a of s.acts ?? []) {
      if (a[0] === "click") await p.getByRole(a[1], { name: new RegExp(a[2], "i") }).first().click({ timeout: 4000 });
      else if (a[0] === "text") await p.getByText(a[1]).first().click({ timeout: 4000 });
      else if (a[0] === "goto") await p.evaluate((h) => { location.hash = h; }, a[1]);
      else if (a[0] === "wait") await p.waitForTimeout(a[1]);
      else if (a[0] === "eval") await p.evaluate(a[1]);
      else if (a[0] === "key") await p.keyboard.press(a[1]);
      await p.waitForTimeout(400);
    }
    const html = await p.evaluate(() => {
      const m = document.querySelector("main"); const d = document.querySelector("[role=dialog]");
      return (m ? m.innerHTML : "") + (d ? "\n<!-- dialog -->\n" + d.outerHTML : "");
    });
    fs.writeFileSync(path.join(SHARED, "ref", s.name + ".html"), html.replace(/></g, ">\n<"));
    if (EXTRA.includes(s)) await p.screenshot({ path: path.join(SHARED, "ref", s.name + ".png") });
    console.log("ref", s.name, html.length);
  } catch (e) { console.log("FAIL", s.name, String(e).split("\n")[0].slice(0, 120)); }
  await ctx.close();
}
await b.close();
