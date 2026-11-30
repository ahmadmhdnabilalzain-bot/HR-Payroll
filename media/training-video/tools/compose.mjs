// Usage: node tools/compose.mjs <chapter-id> [--burn]
// Turns WORK/<id> (frames.json, steps.json, voice.wav) into
// OUT/chapters/<id>.mp4 (+ .srt):
//   screen frames -> constant 30 fps, eased zoom-ins on each step's target
//   (crop + Lanczos), lower-third chapter title, numbered ink-on-paper
//   callout pills (PNG overlays rendered by Chromium with IBM Plex Sans),
//   optional burned captions (libass), voiceover from mix.py.
// The callouts are not part of the page: they stay crisp when it zooms.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { FPS, H, OUT, ROOT, W, WEB, WORK, chapterDir, chromium } from "../lib/config.mjs";

const id = process.argv[2];
const burn = process.argv.includes("--burn");
const dir = chapterDir(id);
const chapter = (await import(`../chapters/${id}.mjs`)).default;
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, "chapters.json"), "utf8"));
const idx = Math.max(0, meta.chapters.findIndex((c) => c.id === id));
const total = meta.chapters.length;
const steps = JSON.parse(fs.readFileSync(path.join(dir, "steps.json"), "utf8"));
const fr = JSON.parse(fs.readFileSync(path.join(dir, "frames.json"), "utf8"));
const outDir = path.join(OUT, "chapters");
fs.mkdirSync(outDir, { recursive: true });
const phone = steps.viewport.width < 700;
const T = (Date.now());

// ---------- 1. frame list with real durations ----------
const lines = [];
const fl = fr.frames;
for (let i = 0; i < fl.length; i++) {
  const start = i === 0 ? fr.T0 : fl[i].t;
  const end = i + 1 < fl.length ? fl[i + 1].t : fr.T1;
  lines.push(`file '${path.join(dir, "frames", fl[i].file)}'`, `duration ${Math.max(0.001, end - start).toFixed(4)}`);
}
lines.push(`file '${path.join(dir, "frames", fl[fl.length - 1].file)}'`);
fs.writeFileSync(path.join(dir, "frames.txt"), lines.join("\n"));
const DUR = steps.duration;

// ---------- 2. zoom plan ----------
const PAD = 90, ZMAX = 1.5, ZMIN = 1.18, RAMP = 0.75;
const zooms = [];
if (!phone) {
  for (const s of steps.steps) {
    if (!s.zoom) continue;
    const a = s.t0 + 0.5, e = s.t1 - 0.45;
    if (e - a < 2.4) continue;
    const z = Math.min(ZMAX, W / (s.zoom.w + 2 * PAD), H / (s.zoom.h + 2 * PAD));
    if (z < ZMIN) continue;
    let cx = s.zoom.x + s.zoom.w / 2, cy = s.zoom.y + s.zoom.h / 2;
    cx = Math.min(W - W / 2 / z, Math.max(W / 2 / z, cx));
    cy += 0.10 * H / z; // target sits in the upper two thirds, clear of captions
    cy = Math.min(H - H / 2 / z, Math.max(H / 2 / z, cy));
    const prev = zooms[zooms.length - 1];
    if (prev && a < prev.e + 0.1) continue;
    zooms.push({ a, e, z, cx, cy, step: s.id });
  }
}
const f = (n) => n.toFixed(3);
const sm = (a, b) => `(pow(clip((t-${f(a)})/${f(b - a)},0,1),2)*(3-2*clip((t-${f(a)})/${f(b - a)},0,1)))`;
const env = (zm) => `(${sm(zm.a, zm.a + RAMP)}-${sm(zm.e - RAMP, zm.e)})`;
const zExpr = zooms.length ? `(1+${zooms.map((zm) => `${f(zm.z - 1)}*${env(zm)}`).join("+")})` : "1";
const cxExpr = zooms.length ? `(${W / 2}+${zooms.map((zm) => `${f(zm.cx - W / 2)}*${env(zm)}`).join("+")})` : `${W / 2}`;
const cyExpr = zooms.length ? `(${H / 2}+${zooms.map((zm) => `${f(zm.cy - H / 2)}*${env(zm)}`).join("+")})` : `${H / 2}`;

// ---------- 3. overlay PNGs ----------
const fontFile = (w) => `file://${WEB}/node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-${w}-normal.woff2`;
const css = `@font-face{font-family:P;font-weight:400;src:url(${fontFile(400)})}
@font-face{font-family:P;font-weight:500;src:url(${fontFile(500)})}
@font-face{font-family:P;font-weight:600;src:url(${fontFile(600)})}
body{margin:0;background:transparent;font-family:P,sans-serif;color:#15171a}
.pill{display:inline-flex;align-items:center;gap:16px;padding:12px 30px 12px 12px;background:#f6f6f4;border:2px solid #15171a;border-radius:999px;font:500 31px/1.2 P;box-shadow:0 8px 26px rgba(16,21,28,.30);white-space:nowrap}
.n{width:42px;height:42px;border-radius:50%;background:#15171a;color:#f6f6f4;display:grid;place-items:center;font:600 23px/1 P}
.lt{display:inline-block;padding:18px 34px 20px 26px;background:#f6f6f4;border-left:10px solid #15171a;box-shadow:0 8px 26px rgba(16,21,28,.30);min-width:420px}
.k{font:500 20px/1 P;letter-spacing:.14em;text-transform:uppercase;color:#5b6068;margin-bottom:10px}
.t{font:600 42px/1.12 P}`;
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const overlays = [];
{
  fs.mkdirSync(path.join(dir, "ov"), { recursive: true });
  const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const shoot = async (name, body) => {
    fs.writeFileSync(path.join(dir, "ov", "page.html"), `<!doctype html><meta charset=utf-8><style>${css}</style><body>${body}</body>`);
    await page.goto(`file://${path.join(dir, "ov", "page.html")}`);
    await page.evaluate(() => document.fonts.ready);
    const el = page.locator("body > *").first();
    const file = path.join(dir, "ov", `${name}.png`);
    await el.screenshot({ path: file, omitBackground: true });
    const b = await el.boundingBox();
    return { file, w: Math.round(b.width), h: Math.round(b.height) };
  };
  const lt = await shoot("lt", `<div style="display:inline-block;padding:34px"><div class="lt"><div class="k">Chapter ${String(idx + 1).padStart(2, "0")} of ${total}</div><div class="t">${esc(chapter.title)}</div></div></div>`);
  overlays.push({ ...lt, a: 0.5, e: 4.8, x: 30, y: 862 - lt.h, tag: "lt" });
  let n = 0;
  for (const s of steps.steps) {
    if (!s.callout) continue;
    const a = s.t0 + 0.35, e = s.t1 - 0.25;
    if (e - a < 1.3) { n++; continue; }
    n++;
    const o = await shoot(`c${n}`, `<div style="display:inline-block;padding:34px"><div class="pill"><span class="n">${n}</span><span>${esc(s.callout)}</span></div></div>`);
    overlays.push({ ...o, a, e, x: Math.round((W - o.w) / 2), y: 970 - o.h, tag: `c${n}` });
  }
  await browser.close();
}

// ---------- 4. captions (srt) ----------
const shown = (t) => t.replace(/Command K/g, "Cmd K");
const srtT = (s) => { const ms = Math.round(s * 1000); const p = (v, n = 2) => String(v).padStart(n, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
const cues = [];
for (const s of steps.steps) {
  const sentences = shown(s.say).split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length === 0) continue;
  const speech = Math.max(0.5, s.vo - 0.15), len = sentences.reduce((n, x) => n + x.length, 0);
  let t = s.t0 + 0.1;
  for (const x of sentences) { const d = speech * (x.length / len); cues.push({ a: t, e: t + d - 0.04, text: x }); t += d; }
}
const srt = cues.map((c, i) => `${i + 1}\n${srtT(c.a)} --> ${srtT(c.e)}\n${c.text}\n`).join("\n");
fs.writeFileSync(path.join(dir, `${id}.srt`), srt);
fs.writeFileSync(path.join(outDir, `${id}.srt`), srt);

// ---------- 5. filter graph ----------
const inputs = ["-f", "concat", "-safe", "0", "-i", path.join(dir, "frames.txt")];
const chain = [];
let base = "v0";
if (phone) {
  const h = 940;
  chain.push(`[0:v]fps=${FPS},scale=-2:${h}:flags=lanczos,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=0xf6f6f4,format=yuv420p[${base}]`);
} else if (zooms.length) {
  chain.push(`[0:v]fps=${FPS},scale=w='trunc(${W}*${zExpr}/2)*2':h='trunc(${H}*${zExpr}/2)*2':eval=frame:flags=lanczos,` +
    `crop=w=${W}:h=${H}:x='clip(${cxExpr}*${zExpr}-${W / 2},0,iw-${W})':y='clip(${cyExpr}*${zExpr}-${H / 2},0,ih-${H})',format=yuv420p[${base}]`);
} else chain.push(`[0:v]fps=${FPS},format=yuv420p[${base}]`);
overlays.forEach((o, i) => {
  const dur = o.e - o.a;
  inputs.push("-loop", "1", "-framerate", String(FPS), "-t", f(dur), "-i", o.file);
  const k = i + 1;
  chain.push(`[${k}:v]format=rgba,fade=t=in:st=0:d=0.3:alpha=1,fade=t=out:st=${f(dur - 0.3)}:d=0.3:alpha=1,setpts=PTS+${f(o.a)}/TB[o${k}]`);
  chain.push(`[${base}][o${k}]overlay=x=${o.x}:y=${o.y}:eof_action=pass:repeatlast=0[b${k}]`);
  base = `b${k}`;
});
if (burn) {
  const at = (x) => { const ms = Math.round(x * 1000), p2 = (v, n = 2) => String(v).padStart(n, "0");
    return `${Math.floor(ms / 3600000)}:${p2(Math.floor(ms / 60000) % 60)}:${p2(Math.floor(ms / 1000) % 60)}.${p2(Math.floor((ms % 1000) / 10))}`; };
  const ass = `[Script Info]\nScriptType: v4.00+\nPlayResX: ${W}\nPlayResY: ${H}\nWrapStyle: 0\n\n[V4+ Styles]\n` +
    "Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\n" +
    "Style: Default,IBM Plex Sans,38,&H00F4F6F6,&H00F4F6F6,&H30151712,&H30151712,0,0,0,0,100,100,0,0,3,14,0,2,220,220,44,1\n\n" +
    "[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n" +
    cues.map((c) => `Dialogue: 0,${at(c.a)},${at(c.e)},Default,,0,0,0,,${c.text}`).join("\n") + "\n";
  fs.writeFileSync(path.join(dir, `${id}.ass`), ass);
  chain.push(`[${base}]subtitles=${path.join(dir, `${id}.ass`)}:fontsdir=${path.join(WORK, "fonts")}[vout]`);
} else chain.push(`[${base}]null[vout]`);
const audioIdx = overlays.length + 1;
inputs.push("-i", path.join(dir, "voice48.wav"));
fs.writeFileSync(path.join(dir, "graph.txt"), chain.join(";\n"));

const outFile = path.join(outDir, `${id}.mp4`);
const args = ["-y", "-hide_banner", "-loglevel", "error", ...inputs,
  "-filter_complex_script", path.join(dir, "graph.txt"), "-map", "[vout]", "-map", `${audioIdx}:a`,
  "-af", "aresample=48000,alimiter=limit=0.89:level=false,apad", "-t", f(DUR + 0.1),
  "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-r", String(FPS),
  "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", outFile];
const t1 = Date.now();
const r = spawnSync("ffmpeg", args, { stdio: "inherit" });
if (r.status !== 0) { console.error("ffmpeg failed"); process.exit(1); }
const info = {
  id, burn, zooms: zooms.map((z) => ({ step: z.step, zoom: +z.z.toFixed(2) })), overlays: overlays.length,
  overlaySeconds: +((t1 - T) / 1000).toFixed(1), encodeSeconds: +((Date.now() - t1) / 1000).toFixed(1), videoSeconds: +DUR.toFixed(1),
};
fs.writeFileSync(path.join(dir, "compose.json"), JSON.stringify(info, null, 1));
console.log(JSON.stringify(info));
