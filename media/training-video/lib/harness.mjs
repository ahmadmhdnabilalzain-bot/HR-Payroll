// Scripted walks of the real app, with a visible cursor, human pacing,
// CDP screencast capture and a per-step timestamp log.
//
//   mode "record":    paced, captured, steps held to the voiceover length
//   mode "preflight": fast, not captured, reports every locator that fails
//
// A chapter is plain data (chapters/<id>.mjs): steps with spoken text,
// callout, zoom target and an act list. See ../README section in
// script.md for the act vocabulary.
import fs from "node:fs";
import path from "node:path";
import { BASE, DSF, GAP, H, W, chromium, ROOT } from "./config.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** "button:Why this number" -> a Playwright locator (first match). */
export function locate(page, spec) {
  const parts = spec.split(" >> ");
  let scope = page;
  for (const part of parts) {
    const i = part.indexOf(":");
    const kind = part.slice(0, i);
    const val = part.slice(i + 1);
    if (kind === "css") scope = scope.locator(val).first();
    else if (kind === "text") scope = scope.getByText(val).first();
    else if (kind === "label") scope = scope.getByLabel(val).first();
    else if (kind === "testid") scope = scope.getByTestId(val).first();
    else scope = scope.getByRole(kind, { name: val.startsWith("=") ? val.slice(1) : new RegExp(val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
      ...(val.startsWith("=") ? { exact: true } : {}) }).first();
  }
  return scope;
}

export class Walker {
  constructor({ id, record, dir, durations = {}, viewport, role, lang }) {
    this.id = id; this.record = record; this.dir = dir;
    this.durations = durations; this.viewport = viewport ?? { width: W, height: H };
    this.role = role; this.lang = lang;
    this.pos = { x: 960, y: 560 };
    this.log = []; this.problems = []; this.frames = [];
    this.lastTarget = null;
  }

  async open() {
    this.browser = await chromium.launch({ args: ["--disable-dev-shm-usage", "--hide-scrollbars", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
    this.ctx = await this.browser.newContext({
      viewport: this.viewport, deviceScaleFactor: this.record ? DSF : 1,
      permissions: ["camera", "geolocation"], geolocation: { latitude: 24.4539, longitude: 54.3773 },
      reducedMotion: "no-preference", locale: "en-GB", timezoneId: "Asia/Dubai",
    });
    const seed = { role: this.role, lang: this.lang };
    await this.ctx.addInitScript((s) => {
      try {
        if (sessionStorage.getItem("__tvSeed") === null) {
          sessionStorage.setItem("__tvSeed", "1");
          localStorage.setItem("opening", "seen");
          if (s.role) localStorage.setItem("signedIn", s.role); else localStorage.removeItem("signedIn");
          if (s.lang) localStorage.setItem("lang", s.lang);
        }
      } catch { /* storage blocked */ }
    }, seed);
    if (this.record) {
      await this.ctx.addInitScript({ path: path.join(ROOT, "lib", "browser-overlay.js") });
    }
    this.page = await this.ctx.newPage();
    this.page.setDefaultTimeout(this.record ? 12000 : 4000);
    this.page.on("crash", () => this.problems.push({ kind: "crash", msg: "page crashed" }));
    this.page.on("pageerror", (e) => this.problems.push({ kind: "pageerror", msg: String(e).slice(0, 200) }));
  }

  async startCapture() {
    fs.mkdirSync(path.join(this.dir, "frames"), { recursive: true });
    this.cdp = await this.ctx.newCDPSession(this.page);
    let n = 0;
    this.cdp.on("Page.screencastFrame", (ev) => {
      this.cdp.send("Page.screencastFrameAck", { sessionId: ev.sessionId }).catch(() => {});
      const file = `f${String(++n).padStart(6, "0")}.jpg`;
      fs.writeFileSync(path.join(this.dir, "frames", file), Buffer.from(ev.data, "base64"));
      this.frames.push({ t: ev.metadata.timestamp, file });
    });
    this.T0 = Date.now() / 1000;
    await this.cdp.send("Page.startScreencast", { format: "jpeg", quality: 90,
      maxWidth: Math.round(this.viewport.width * DSF), maxHeight: Math.round(this.viewport.height * DSF),
      everyNthFrame: 1 });
  }

  async stopCapture() {
    this.T1 = Date.now() / 1000;
    await this.cdp.send("Page.stopScreencast").catch(() => {});
    fs.writeFileSync(path.join(this.dir, "frames.json"),
      JSON.stringify({ T0: this.T0, T1: this.T1, frames: this.frames }));
  }

  now() { return Date.now() / 1000 - (this.T0 ?? 0); }

  // ---------- human-like input ----------
  async moveTo(x, y, ms = 650) {
    if (!this.record) { await this.page.mouse.move(x, y); this.pos = { x, y }; return; }
    const { x: x0, y: y0 } = this.pos;
    const dx = x - x0, dy = y - y0, dist = Math.hypot(dx, dy);
    if (dist < 2) return;
    const dur = Math.min(1100, Math.max(280, ms * Math.min(1, dist / 700 + 0.35)));
    const bend = rnd(-0.07, 0.07) * dist;
    const cx = x0 + dx * 0.5 + (-dy / dist) * bend, cy = y0 + dy * 0.5 + (dx / dist) * bend;
    const t0 = Date.now();
    for (;;) {
      const k = Math.min(1, (Date.now() - t0) / dur), e = ease(k);
      const px = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * cx + e * e * x;
      const py = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * cy + e * e * y;
      await this.page.mouse.move(px, py);
      if (k >= 1) break;
      await sleep(12);
    }
    this.pos = { x, y };
  }

  async boxOf(loc, { scroll = true } = {}) {
    await loc.waitFor({ state: "visible" });
    if (scroll) {
      let b = await loc.boundingBox();
      const vh = this.viewport.height;
      if (b && (b.y < 130 || b.y + b.height > vh - 140)) {
        await loc.evaluate((el) => el.scrollIntoView({ block: "center", behavior: this.record ? "smooth" : "instant" }));
        await sleep(this.record ? 800 : 50);
      }
    }
    return loc.boundingBox();
  }

  async click(spec) {
    const loc = locate(this.page, spec);
    const b = await this.boxOf(loc);
    if (!b) throw new Error(`no box for ${spec}`);
    this.lastTarget = b;
    await this.moveTo(b.x + b.width * rnd(0.35, 0.65), b.y + b.height * rnd(0.4, 0.6));
    if (this.record) await sleep(rnd(160, 260));
    await this.page.mouse.down();
    await sleep(this.record ? rnd(60, 110) : 0);
    await this.page.mouse.up();
    await sleep(this.record ? rnd(250, 380) : 350);
  }

  async hover(spec) {
    const loc = locate(this.page, spec);
    const b = await this.boxOf(loc);
    if (!b) throw new Error(`no box for ${spec}`);
    this.lastTarget = b;
    await this.moveTo(b.x + b.width * 0.5, b.y + b.height * 0.5);
  }

  async type(spec, text) {
    await this.click(spec);
    await this.page.keyboard.type(text, { delay: this.record ? 0 : 0 });
  }

  async typeHuman(text) {
    for (const ch of text) {
      await this.page.keyboard.type(ch);
      await sleep(this.record ? rnd(45, 105) : 0);
    }
  }

  async scroll(dy) {
    const steps = this.record ? 14 : 1;
    for (let i = 0; i < steps; i++) {
      await this.page.mouse.wheel(0, dy / steps);
      if (this.record) await sleep(30);
    }
    if (this.record) await sleep(300);
  }

  // ---------- acts ----------
  async act(a) {
    const [kind, ...r] = a;
    const p = this.page;
    switch (kind) {
      case "go": {
        await p.evaluate((h) => { location.hash = h; }, r[0]);
        await p.getByRole("heading", { level: 1 }).first().waitFor().catch(() => {});
        await sleep(this.record ? 900 : 350);
        await this.guardPage(r[0]); break;
      }
      case "load": {
        await p.goto(BASE + (r[0] ?? "/"));
        await p.getByRole("heading").first().waitFor().catch(() => {});
        await sleep(this.record ? 1200 : 200); await this.syncCursor(); break;
      }
      case "click": await this.click(r[0]); break;
      case "hover": await this.hover(r[0]); break;
      case "type": await this.click(r[0]); if (this.record) await this.typeHuman(r[1]); else await p.keyboard.type(r[1]); break;
      case "fill": { await this.click(r[0]); await locate(p, r[0]).fill(""); if (this.record) await this.typeHuman(r[1]); else await p.keyboard.type(r[1]); break; }
      case "key": await p.keyboard.press(r[0]); if (this.record) await sleep(500); break;
      case "scroll": await this.scroll(r[0]); break;
      case "wait": if (this.record) await sleep(r[0]); break;
      case "expect": await locate(p, r[0]).waitFor({ state: "visible" }); break;
      case "enabled": { const l = locate(p, r[0]); await l.waitFor({ state: "visible" });
        if (!(await l.isEnabled())) throw new Error(`${r[0]} is disabled`); break; }
      case "role": { // switch person in the same tab: role menu
        await this.click("button:Signed in as");
        await this.click(`menuitemradio:${r[0]}`); await sleep(this.record ? 900 : 150); break;
      }
      case "signin": { // sign in as a person id or role word, keep the demo story
        await p.evaluate((w) => localStorage.setItem("signedIn", w), r[0]);
        await p.reload(); await p.locator("main").first().waitFor().catch(() => {});
        await sleep(this.record ? 1200 : 200); await this.syncCursor(); break;
      }
      case "target": { // remember a box for the zoom without clicking
        const b = await this.boxOf(locate(p, r[0]), { scroll: false }); this.lastTarget = b; break;
      }
      case "fn": await r[0](this); break;
      default: throw new Error(`unknown act ${kind}`);
    }
  }

  /** A route that opens an error page must fail the walk, not film it. */
  async guardPage(where) {
    const bad = await this.page.evaluate(() => {
      const m = document.querySelector("main")?.innerText ?? document.body.innerText;
      const hit = /This page does not exist|This page is for|There is no one with this staff link|You cannot open this page|No such letter|No settlement document has been issued/.exec(m);
      return hit ? hit[0] : null;
    });
    if (bad) throw new Error(`${where} opens an error page: "${bad}"`);
  }

  async syncCursor() {
    if (!this.record) return;
    await this.page.evaluate(({ x, y }) => window.__tvOverlay?.set(x, y, true), this.pos).catch(() => {});
  }

  /** Union of boxes for a zoom target, in CSS px. null when none resolves. */
  async zoomBox(spec) {
    if (!spec) return null;
    if (spec === "click") {
      const t = this.lastTarget;
      return t ? { x: t.x, y: t.y, w: t.width, h: t.height } : null;
    }
    const list = Array.isArray(spec) ? spec : [spec];
    let box = null;
    for (const s of list) {
      const l = locate(this.page, s);
      if (!(await l.isVisible().catch(() => false))) continue;
      const b = await l.boundingBox();
      if (!b) continue;
      box = box ? { x: Math.min(box.x, b.x), y: Math.min(box.y, b.y),
        w: Math.max(box.x + box.w, b.x + b.width) - Math.min(box.x, b.x),
        h: Math.max(box.y + box.h, b.y + b.height) - Math.min(box.y, b.y) }
        : { x: b.x, y: b.y, w: b.width, h: b.height };
    }
    return box;
  }

  async runStep(step, i) {
    const t0 = this.now();
    const entry = { i, id: step.id, say: step.say ?? "", callout: step.callout ?? null, t0, acts: [], problems: [] };
    this.lastTarget = null;
    const vo = this.durations[step.id] ?? 0;
    const want = Math.max(vo + GAP, step.hold ?? 0, 0.8);
    let zoomDone = false;
    const measureZoom = async () => {
      if (!step.zoom || zoomDone) return;
      zoomDone = true;
      entry.tZoom = this.now();
      entry.zoom = await this.zoomBox(step.zoom);
      if (!entry.zoom) entry.problems.push({ act: "zoom", msg: `target not visible: ${JSON.stringify(step.zoom)}` });
    };
    for (const a of step.acts ?? []) {
      const ta = this.now();
      if (a[0] === "hold") {
        // Measure the zoom target now, then wait out part of the voiceover
        // before the remaining acts (e.g. close a panel after it is read).
        await measureZoom();
        const left = t0 + (a[1] ?? 1) * want - this.now();
        if (this.record && left > 0) await sleep(left * 1000);
        continue;
      }
      try { await this.act(a); entry.acts.push({ a: a[0], t: ta, ok: true }); }
      catch (e) {
        const msg = String(e.message ?? e).split("\n")[0].slice(0, 160);
        entry.problems.push({ act: JSON.stringify(a.filter((x) => typeof x !== "function")).slice(0, 120), msg });
        entry.acts.push({ a: a[0], t: ta, ok: false });
      }
    }
    const tDone = this.now();
    entry.tActs = tDone;
    await measureZoom();
    if (this.record) {
      const left = t0 + want - this.now();
      if (left > 0) await sleep(left * 1000);
      if (this.now() - t0 > want + 1.5) entry.overran = +(this.now() - t0 - want).toFixed(2);
    }
    entry.t1 = this.now();
    entry.vo = this.durations[step.id] ?? 0;
    this.log.push(entry);
    return entry;
  }

  async run(chapter) {
    await this.open();
    if (this.record) {
      await this.page.goto(BASE + (chapter.start ?? "/"));
      await this.page.getByRole("heading").first().waitFor().catch(() => {});
      await sleep(900);
      await this.page.evaluate(({ x, y }) => window.__tvOverlay?.set(x, y, true), this.pos);
      await this.startCapture();
      await sleep(500);
    } else {
      this.T0 = Date.now() / 1000;
      await this.page.goto(BASE + (chapter.start ?? "/"));
      await this.page.getByRole("heading").first().waitFor().catch(() => {});
    }
    let i = 0;
    for (const step of chapter.steps) await this.runStep(step, i++);
    if (this.record) { await sleep(600); await this.stopCapture(); }
    await this.browser.close();
    const out = { id: chapter.id, record: this.record, steps: this.log, problems: this.problems,
      viewport: this.viewport, dsf: this.record ? DSF : 1,
      duration: this.record ? this.T1 - this.T0 : null };
    fs.mkdirSync(this.dir, { recursive: true });
    fs.writeFileSync(path.join(this.dir, this.record ? "steps.json" : "preflight.json"), JSON.stringify(out, null, 1));
    return out;
  }
}
