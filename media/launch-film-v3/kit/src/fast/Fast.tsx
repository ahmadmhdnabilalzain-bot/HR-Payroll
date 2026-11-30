import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, FONT, NUMS, Grain, cropStyle } from "../main/parts";
import { Wordmark } from "../main/beats";
import vo from "./vo.json";
import trkA from "./data/trk_F05a2.json";

/* The fast treatment of the main film: 30 frames a second, cuts under 3 s, the product inside the footage.
 * Every element is a function of the frame and never rests: no frame repeats. Times are seconds. */
export const F30 = 30;
export const FAST_FRAMES = 735;
type Region = [number, number, number, number];
const E = { out: Easing.out(Easing.cubic), io: Easing.inOut(Easing.cubic), snap: Easing.bezier(0.16, 1, 0.3, 1), in: Easing.in(Easing.cubic) };
const p = (t: number, t0: number, d: number, e: keyof typeof E = "snap") => E[e](interpolate(t, [t0, t0 + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const useT = () => useCurrentFrame() / F30;
const W = 1920, H = 1080;
const wordAt = (line: string, w: string) => { const l = (vo as any).lines.find((x: any) => x.id === line); const k = l.words.find((x: any) => x.w.toLowerCase().startsWith(w)); return k ? k.s : l.words[0].s; };

/* ---------------------------------------------------------------- footage, full bleed, always moving */
const Shot: React.FC<{ file: string; from?: number; len: number; z0?: number; z1?: number; ox?: number; oy?: number; dark?: number; whip?: -1 | 0 | 1; children?: React.ReactNode }> =
  ({ file, from = 0, len, z0 = 1.04, z1 = 1.12, ox = 50, oy = 50, dark = 0.25, whip = 1, children }) => {
    const f = useCurrentFrame();
    const k = f / len;
    const inn = whip ? 1 - p(f, 0, 5, "out") : 0;          // 5-frame whip in
    const out = whip ? p(f, len - 4, 4, "in") : 0;         // 4-frame whip out
    const dx = whip * (inn * 260 - out * 260);
    const blur = (inn + out) * 38;
    return (
      <AbsoluteFill style={{ backgroundColor: C.deep, overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `translateX(${dx}px) scale(${lerp(z0, z1, k) + (inn + out) * 0.06})`, transformOrigin: `${ox}% ${oy}%`, filter: blur > 0.5 ? `url(#whip${Math.round(blur / 6)})` : undefined }}>
          <OffthreadVideo src={staticFile(`f30/${file}.mp4`)} startFrom={from} muted style={{ width: W, height: H, objectFit: "cover", filter: "contrast(1.08) saturate(0.88) brightness(0.9)" }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(11,15,20,${dark}) 0%, rgba(11,15,20,${dark * 0.4}) 40%, rgba(11,15,20,${dark + 0.3}) 100%)` }} />
        {children}
      </AbsoluteFill>
    );
  };
const WhipDefs: React.FC = () => (
  <svg width="0" height="0" style={{ position: "absolute" }}>
    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((n) => <filter key={n} id={`whip${n}`} x="-20%" width="140%"><feGaussianBlur stdDeviation={`${n * 6} 0`} /></filter>)}
  </svg>
);

/* ---------------------------------------------------------------- kinetic type */
const Slam: React.FC<{ text: string; at: number; size?: number; y?: number; x?: number; align?: "left" | "center"; sub?: string }> = ({ text, at, size = 210, y = 400, x = 130, align = "left", sub }) => {
  const t = useT();
  const k = p(t, at, 0.2), live = t >= at ? 1 : 0;
  return (
    <div style={{ position: "absolute", left: align === "center" ? 0 : x, width: align === "center" ? W : undefined, top: y, textAlign: align, fontFamily: FONT, color: C.paper, opacity: live }}>
      {sub ? <div style={{ fontSize: 30, letterSpacing: 6, textTransform: "uppercase", color: C.warm, fontWeight: 500, marginBottom: 14, opacity: p(t, at + 0.05, 0.3) }}>{sub}</div> : null}
      <div style={{ fontSize: size, fontWeight: 600, letterSpacing: -size * 0.035, lineHeight: 0.98, transform: `scale(${lerp(1.22, 1, k) + (t - at) * 0.012})`, transformOrigin: align === "center" ? "50% 60%" : "0% 60%", filter: `blur(${(1 - k) * 14}px)`, textShadow: "0 8px 60px rgba(0,0,0,0.55)" }}>{text}</div>
    </div>
  );
};
const Words: React.FC<{ line: string; size?: number; y: number; x?: number; hot?: string; center?: boolean; t0?: number }> = ({ line, size = 120, y, x = 130, hot, center, t0 = 0 }) => {
  const t = useT() + t0;
  const l = (vo as any).lines.find((q: any) => q.id === line);
  return (
    <div style={{ position: "absolute", left: center ? 0 : x, width: center ? W : 1500, top: y, textAlign: center ? "center" : "left", fontFamily: FONT, fontSize: size, fontWeight: 600, letterSpacing: -size * 0.03, lineHeight: 1.04, color: C.paper, textShadow: "0 8px 60px rgba(0,0,0,0.6)" }}>
      {l.words.map((w: any, i: number) => {
        const k = p(t, w.s - 0.04, 0.18);
        const isHot = hot && w.w.toLowerCase().startsWith(hot);
        return <span key={i} style={{ display: "inline-block", marginRight: size * 0.24, opacity: k, transform: `translateY(${(1 - k) * 46}px) scale(${1 + (t - w.s) * 0.006})`, filter: `blur(${(1 - k) * 10}px)`, color: isHot ? C.warm : C.paper }}>{w.w}</span>;
      })}
    </div>
  );
};

/* ---------------------------------------------------------------- a real screen pinned to a tracked quad */
const m3d = (w: number, h: number, q: number[][]) => {   // homography (0,0)(w,0)(w,h)(0,h) -> q, as a CSS matrix3d
  const A: number[][] = [], b: number[] = [], src = [[0, 0], [w, 0], [w, h], [0, h]];
  for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
  for (let i = 0; i < 8; i++) {                            // Gauss-Jordan
    let m = i; for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
    for (let r = 0; r < 8; r++) if (r !== i) { const k = A[r][i] / A[i][i]; for (let c = i; c < 8; c++) A[r][c] -= k * A[i][c]; b[r] -= k * b[i]; }
  }
  const h8 = b.map((v, i) => v / A[i][i]);
  return `matrix3d(${h8[0]},${h8[3]},0,${h8[6]},${h8[1]},${h8[4]},0,${h8[7]},0,0,1,0,${h8[2]},${h8[5]},0,1)`;
};
const Insert: React.FC<{ trk: { quads: number[][][] }; from: number; src: string; region: Region; k?: number }> = ({ trk, from, src, region, k = 1.5 }) => {
  const f = useCurrentFrame();
  const q = trk.quads[Math.min(trk.quads.length - 1, from + f)].map(([x, y]) => [x * k, y * k]);
  const w = 800, h = (w * region[3]) / region[2];
  return <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "0 0", transform: m3d(w, h, q), ...cropStyle(src, region, w), filter: "blur(2.2px) brightness(0.93) saturate(0.9)", boxShadow: "0 0 60px rgba(180,200,230,0.35)" }} />;
};

/* ---------------------------------------------------------------- labels that leave the screen and scatter into the room */
const CHIPS: [string, string, number, number][] = [["Hours", "hours", 980, 250], ["Leave", "leave", 1380, 420], ["Visas", "visas", 760, 560], ["Bank details", "bank", 1240, 700], ["Loans", "loans", 520, 330], ["Sign-offs", "sign", 1500, 190]];
const Chips: React.FC<{ t0: number; ox: number; oy: number }> = ({ t0, ox, oy }) => {
  const t = useT() + t0;                                    // film time
  const gone = p(t, 10.9, 0.5, "in");
  return (
    <>
      {CHIPS.map(([label, w, x, y], i) => {
        const at = wordAt("o5_0", w), k = p(t, at - 0.05, 0.45), drift = t - at;
        const far = p(t, 10.1, 0.9, "io");                  // "each in a different place": they pull apart
        const cx = lerp(ox, x, k) + Math.sin(drift * 0.9 + i) * 10 + (x - 960) * 0.28 * far, cy = lerp(oy, y, k) + Math.cos(drift * 0.7 + i * 2) * 8 + (y - 480) * 0.3 * far;
        return (
          <div key={label} style={{ position: "absolute", left: cx, top: cy, transform: `translate(-50%,-50%) scale(${lerp(0.25, 1, k) + drift * 0.01}) rotate(${(i % 2 ? 1 : -1) * (2.5 - k * 2.5) + Math.sin(drift + i) * 0.6}deg)`, opacity: (t >= at - 0.05 ? k : 0) * (1 - gone), filter: `blur(${(1 - k) * 8 + gone * 10}px)`, fontFamily: FONT, fontSize: 54, fontWeight: 600, letterSpacing: -1.2, color: C.ink, background: "rgba(244,246,248,0.94)", borderRadius: 16, padding: "14px 30px", boxShadow: "0 24px 70px rgba(0,0,0,0.5)", whiteSpace: "nowrap" }}>{label}</div>
        );
      })}
    </>
  );
};

/* ---------------------------------------------------------------- the figure */
const Counter: React.FC = () => {
  const t = useT();
  const k = p(t, 0.05, 0.75, "out"), v = 933730.94 * k;
  const s = v.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), [a, b] = s.split(".");
  const lock = p(t, 0.8, 0.25);
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 45%, rgba(201,204,209,0.12) 0%, rgba(201,204,209,0) 70%)", transform: `scale(${1 + t * 0.05})` }} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 150 + i * 130 + ((t * 90) % 130), height: 1, background: C.hair, opacity: 0.5 }} />)}
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", fontFamily: FONT, fontSize: 30, letterSpacing: 6, color: C.g5, fontWeight: 500, opacity: p(t, 0, 0.2) }}>OCTOBER · NET PAY</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 320, textAlign: "center", fontFamily: FONT, fontFeatureSettings: NUMS, color: C.paper, transform: `scale(${lerp(0.9, 1, p(t, 0, 0.3)) + lock * 0.03 + t * 0.012})`, filter: `blur(${(1 - k) * 5}px)` }}>
        <span style={{ fontSize: 60, fontWeight: 500, color: C.g5, marginRight: 22, verticalAlign: "top", position: "relative", top: 40 }}>AED</span>
        <span style={{ fontSize: 300, fontWeight: 500, letterSpacing: -10 }}>{a}</span><span style={{ fontSize: 120, fontWeight: 500, color: C.g3 }}>.{b}</span>
      </div>
      <div style={{ position: "absolute", left: W / 2 - 620 * lock, width: 1240 * lock, top: 700, height: 6, borderRadius: 3, background: C.warm }} />
      <Words line="o7_0" y={770} size={96} center hot="this" t0={14.0} />
      <Grain />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- the camera travels through real screens */
const FLY: [string, string, Region][] = [
  ["People", "person-aisha", [216, 96, 1224, 765]], ["Pay", "home", [216, 96, 1224, 765]], ["Sign-off", "L8-signed", [216, 96, 1224, 765]], ["Books", "L10-journal-pr", [216, 96, 1224, 765]],
  ["Suppliers", "w8-payables", [216, 96, 1224, 765]], ["Pipeline", "w8-crm-pipeline", [216, 96, 1224, 765]], ["Reports", "w8-rep-builder", [216, 96, 1224, 765]], ["Assistant", "w8-assist", [216, 96, 1224, 765]],
];
const STOPS = [17.25, 17.8, 18.32, 18.86, 19.42, 19.98, 20.56, 21.2];   // film time the camera reaches each plane
const Fly: React.FC<{ t0: number }> = ({ t0 }) => {
  const t = useT() + t0;
  const D = 1700, P = 1150;
  let cam = -1400;                                           // camera depth
  for (let i = 0; i < STOPS.length; i++) { const a = i ? STOPS[i - 1] : t0, z0 = i ? (i - 1) * D - 240 : -1400; if (t >= a) cam = lerp(z0, i * D - 240, p(t, a, STOPS[i] - a, "io")); }
  cam += (t - t0) * 9;                                      // never at rest
  const grid = p(t, 21.75, 0.7, "snap"), gout = p(t, 21.6, 0.3, "in");
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 65% at 50% 40%, rgba(201,204,209,0.13) 0%, rgba(201,204,209,0) 72%)", transform: `scale(${1 + (t - t0) * 0.02})` }} />
      {[...Array(9)].map((_, i) => { const d = ((i * 600 - cam * 0.5) % 5400 + 5400) % 5400, s = P / (P + d); return <div key={i} style={{ position: "absolute", left: W / 2 - 1500 * s, width: 3000 * s, top: H / 2 + 520 * s, height: 1.5, background: C.hair, opacity: 0.9 * (1 - gout) * Math.min(1, d / 300) }} />; })}
      {FLY.map(([label, src, region], i) => i).reverse().map((i) => {
        const [label, src, region] = FLY[i];
        const d = i * D - cam; if (d < -105 || d > 7000) return null;
        const s = P / (P + d), side = i % 2 ? 1 : -1, pw = 1320, ph = (pw * region[3]) / region[2];
        const near = Math.max(0, Math.min(1, (150 - d) / 250)), far = Math.min(1, d / 4200), lab = Math.max(0, Math.min(1, (1500 - d) / 500));
        return (
          <div key={i} style={{ position: "absolute", left: W / 2, top: H / 2 - 20, transform: `translate(${side * (300 + near * 900) * s}px, ${(i % 3 - 1) * 40 * s}px) scale(${s}) rotateY(${-side * 13}deg) rotateX(3deg)`, opacity: (1 - near) * (1 - far * 0.75) * (1 - gout), filter: `blur(${far * 6}px)` }}>
            <div style={{ position: "absolute", left: -pw / 2, top: -ph / 2, width: pw, height: ph, borderRadius: 26, backgroundColor: "#fff", ...cropStyle(src, region, pw), boxShadow: "0 60px 160px rgba(0,0,0,0.6), 0 0 0 1.5px rgba(255,255,255,0.14)" }} />
            <div style={{ position: "absolute", left: side > 0 ? -pw / 2 - 30 : undefined, right: side < 0 ? -pw / 2 - 30 : undefined, top: -ph / 2 - 150, transform: side > 0 ? "translateX(-100%)" : "translateX(100%)", fontFamily: FONT, fontSize: 150, fontWeight: 600, letterSpacing: -5, color: C.paper, whiteSpace: "nowrap", textShadow: "0 10px 60px rgba(0,0,0,0.6)", opacity: lab }}>{label}</div>
          </div>
        );
      })}
      {/* the wall: all eight at once */}
      {grid > 0 ? FLY.map(([label, src, region], i) => {
        const k = p(t, 21.75 + i * 0.04, 0.6, "snap"), col = i % 4, row = Math.floor(i / 4), pw = 400, ph = (pw * region[3]) / region[2];
        const x = 130 + col * 420, y = 150 + row * 290, z = 1 + (t - 21.75) * 0.014;
        return (
          <div key={label} style={{ position: "absolute", left: x, top: y, width: pw, opacity: k, transform: `translateY(${(1 - k) * 120}px) scale(${lerp(1.5, 1, k) * z}) rotateX(${(1 - k) * 25}deg)`, filter: `blur(${(1 - k) * 12}px)`, transformOrigin: "50% 50%" }}>
            <div style={{ width: pw, height: ph, borderRadius: 12, backgroundColor: "#fff", ...cropStyle(src, region, pw), boxShadow: "0 30px 80px rgba(0,0,0,0.55)" }} />
            <div style={{ marginTop: 12, fontFamily: FONT, fontSize: 24, fontWeight: 500, color: C.g3, letterSpacing: 0.4 }}>{label}</div>
          </div>
        );
      }) : null}
      <div style={{ position: "absolute", left: 0, right: 0, top: 800, opacity: grid }}><Words line="o9_2" y={0} size={110} center hot="explained" t0={t0} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 56, textAlign: "center", fontFamily: FONT, fontSize: 34, fontWeight: 500, color: C.g3, letterSpacing: 1, opacity: p(t, wordAt("o9_1", "in") - 0.05, 0.25) * (1 - p(t, 21.6, 0.25, "in")), transform: `translateY(${(1 - p(t, wordAt("o9_1", "in"), 0.3)) * -14}px)` }}>العربية · English</div>
      <div style={{ position: "absolute", right: 110, bottom: 40, fontFamily: FONT, fontSize: 22, color: C.g7 }}>Sample data · Zarqan Demo Bank</div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 78% 78% at 50% 50%, rgba(0,0,0,0) 58%, rgba(4,6,9,0.5) 100%)" }} />
      <Grain />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- the opening, 0:00 to 0:24.5 */
const S = (a: number, b: number, el: React.ReactNode) => <Sequence from={a} durationInFrames={b - a}>{el}</Sequence>;
export const Fast: React.FC<{ audio?: boolean }> = ({ audio = true }) => (
  <AbsoluteFill style={{ backgroundColor: C.deep }}>
    <WhipDefs />
    {S(0, 36, <Shot file="F01_take1" from={20} len={36} whip={0} z0={1.02} z1={1.1}><Slam text="Every month," at={0.08} size={150} y={380} /></Shot>)}
    {S(36, 72, <Shot file="F02a_take1" from={30} len={36}><Slam text="a promise." at={0.0} size={190} y={420} sub="to your people" /></Shot>)}
    {S(72, 102, <Shot file="F02b_take1" from={25} len={30} whip={-1}><Slam text="Paid." at={0.0} size={300} y={330} /></Shot>)}
    {S(102, 132, <Shot file="F02c_take1" from={40} len={30}><Slam text="In full." at={0.0} size={300} y={330} /></Shot>)}
    {S(132, 165, <Shot file="F17_take2" from={10} len={33} whip={-1} ox={20} oy={25} z0={1.25} z1={1.4}><Slam text="On time." at={0.0} size={300} y={420} x={700} /></Shot>)}
    {S(165, 234, <Shot file="F05a_take2" from={0} len={69} z0={1} z1={1} whip={0} dark={0.12}><Insert trk={trkA as any} from={0} src="home" region={[216, 96, 1224, 640]} /><Chips t0={5.5} ox={390} oy={480} /></Shot>)}
    {S(234, 294, <Shot file="F05b_take2" from={20} len={60} whip={0} dark={0.2}><Chips t0={7.8} ox={390} oy={480} /></Shot>)}
    {S(294, 345, <Shot file="F14b_take1" from={15} len={51} dark={0.2}><Chips t0={9.8} ox={390} oy={480} /><div style={{ position: "absolute", left: 0, right: 0, top: 840 }}><Words line="o5_1" y={0} size={96} center hot="different" t0={9.8} /></div></Shot>)}
    {S(345, 420, <Shot file="F05c_take1" from={8} len={75} whip={-1} ox={30} oy={40} z0={1.02} z1={1.1} dark={0.3}><div style={{ position: "absolute", left: 0, top: 0 }}><Words line="o6_0" y={760} size={92} x={130} hot="nobody" t0={11.5} /></div></Shot>)}
    {S(420, 465, <Counter />)}
    {S(465, 510, <Wordmark len={1.5} />)}
    {S(510, FAST_FRAMES, <Fly t0={17.0} />)}
    {audio ? (<><Audio src={staticFile("main/vo_fast.wav")} /><Audio src={staticFile("main/music.wav")} volume={(f) => 0.8 * Math.min(1, f / 10) * Math.min(1, (FAST_FRAMES - f) / 30)} /></>) : null}
  </AbsoluteFill>
);
