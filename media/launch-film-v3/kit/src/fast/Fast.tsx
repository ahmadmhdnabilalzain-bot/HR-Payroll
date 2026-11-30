import React from "react";
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, FONT, NUMS, Grain, cropStyle } from "../main/parts";
import { Wordmark } from "../main/beats";
import vo from "./vo.json";
import trkA from "./data/trk_F05a2.json";

/* The fast treatment of the main film: 30 frames a second, cuts under 3 s, the product inside the footage.
 * Every element is a function of the frame and never rests: no frame repeats. Times are seconds. */
export const F30 = 30;
export const FAST_FRAMES = 3960;
const OPEN = 735;
type Region = [number, number, number, number];
const E = { out: Easing.out(Easing.cubic), io: Easing.inOut(Easing.cubic), snap: Easing.bezier(0.16, 1, 0.3, 1), in: Easing.in(Easing.cubic) };
export const p = (t: number, t0: number, d: number, e: keyof typeof E = "snap") => E[e](interpolate(t, [t0, t0 + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const useT = () => useCurrentFrame() / F30;
const W = 1920, H = 1080;
export const VoCtx = React.createContext<any>(vo);
export const DirCtx = React.createContext<string>("f30");
const wordIn = (v: any, line: string, w: string) => { const l = v.lines.find((x: any) => x.id === line); const k = l.words.find((x: any) => x.w.toLowerCase().startsWith(w)); return k ? k.s : l.words[0].s; };
const wordAt = (line: string, w: string) => { const l = (vo as any).lines.find((x: any) => x.id === line); const k = l.words.find((x: any) => x.w.toLowerCase().startsWith(w)); return k ? k.s : l.words[0].s; };

/* ---------------------------------------------------------------- footage, full bleed, always moving */
export const Shot: React.FC<{ file: string; from?: number; len: number; z0?: number; z1?: number; ox?: number; oy?: number; dark?: number; whip?: -1 | 0 | 1; children?: React.ReactNode }> =
  ({ file, from = 0, len, z0 = 1.04, z1 = 1.17, ox = 50, oy = 50, dark = 0.25, whip = 1, children }) => {
    const f = useCurrentFrame(), dir = React.useContext(DirCtx);
    const k = f / len;
    const inn = whip ? 1 - p(f, 0, 5, "out") : 0;          // 5-frame whip in
    const out = whip ? p(f, len - 4, 4, "in") : 0;         // 4-frame whip out
    const dx = whip * (inn * 260 - out * 260);
    const blur = (inn + out) * 38;
    return (
      <AbsoluteFill style={{ backgroundColor: C.deep, overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `translateX(${dx}px) scale(${lerp(z0, z1, k) + (inn + out) * 0.06})`, transformOrigin: `${ox}% ${oy}%`, filter: blur > 0.5 ? `url(#whip${Math.round(blur / 6)})` : undefined }}>
          <OffthreadVideo src={staticFile(`${dir}/${file}.mp4`)} startFrom={from} muted style={{ width: W, height: H, objectFit: "cover", filter: "contrast(1.08) saturate(0.88) brightness(0.9)" }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(11,15,20,${dark}) 0%, rgba(11,15,20,${dark * 0.4}) 40%, rgba(11,15,20,${dark + 0.3}) 100%)` }} />
        {children}
      </AbsoluteFill>
    );
  };
/** Every capture used is loaded before the first frame that shows it: a CSS background alone is not waited for. */
export const Preload: React.FC<{ caps: string[] }> = ({ caps }) => <div style={{ position: "absolute", left: 0, top: 0, width: 4, height: 4, overflow: "hidden", opacity: 0.01 }}>{caps.map((c) => <Img key={c} src={staticFile(`cap/${c}.png`)} style={{ width: 4, height: 4 }} />)}</div>;
export const WhipDefs: React.FC = () => (
  <svg width="0" height="0" style={{ position: "absolute" }}>
    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((n) => <filter key={n} id={`whip${n}`} x="-20%" width="140%"><feGaussianBlur stdDeviation={`${n * 6} 0`} /></filter>)}
  </svg>
);

/* ---------------------------------------------------------------- kinetic type */
export const Slam: React.FC<{ text: string; at: number; size?: number; y?: number; x?: number; align?: "left" | "center"; sub?: string }> = ({ text, at, size = 210, y = 400, x = 130, align = "left", sub }) => {
  const t = useT();
  const k = p(t, at, 0.2), live = t >= at ? 1 : 0;
  return (
    <div style={{ position: "absolute", left: align === "center" ? 0 : x, width: align === "center" ? W : undefined, top: y, textAlign: align, fontFamily: FONT, color: C.paper, opacity: live }}>
      {sub ? <div style={{ fontSize: 30, letterSpacing: 6, textTransform: "uppercase", color: C.warm, fontWeight: 500, marginBottom: 14, opacity: p(t, at + 0.05, 0.3) }}>{sub}</div> : null}
      <div style={{ fontSize: size, fontWeight: 600, letterSpacing: -size * 0.035, lineHeight: 0.98, transform: `scale(${lerp(1.22, 1, k) + (t - at) * 0.012})`, transformOrigin: align === "center" ? "50% 60%" : "0% 60%", filter: ((1 - k) * 14) > 0.05 ? `blur(${(1 - k) * 14}px)` : undefined, textShadow: "0 8px 60px rgba(0,0,0,0.55)" }}>{text}</div>
    </div>
  );
};
export const Words: React.FC<{ line: string; size?: number; y: number; x?: number; hot?: string; center?: boolean; t0?: number }> = ({ line, size = 120, y, x = 130, hot, center, t0 = 0 }) => {
  const t = useT() + t0;
  const l = React.useContext(VoCtx).lines.find((q: any) => q.id === line);
  return (
    <div style={{ position: "absolute", left: center ? 0 : x, width: center ? W : 1500, top: y, textAlign: center ? "center" : "left", fontFamily: FONT, fontSize: size, fontWeight: 600, letterSpacing: -size * 0.03, lineHeight: 1.04, color: C.paper, textShadow: "0 8px 60px rgba(0,0,0,0.6)" }}>
      {l.words.map((w: any, i: number) => {
        const k = p(t, w.s - 0.04, 0.18);
        const isHot = hot && w.w.toLowerCase().startsWith(hot);
        return <span key={i} style={{ display: "inline-block", marginRight: size * 0.24, opacity: k, transform: `translateY(${(1 - k) * 46}px) scale(${1 + (t - w.s) * 0.006})`, filter: ((1 - k) * 10) > 0.05 ? `blur(${(1 - k) * 10}px)` : undefined, color: isHot ? C.warm : C.paper }}>{w.w}</span>;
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
export const Insert: React.FC<{ trk: { quads: number[][][] }; from: number; src: string; region: Region; k?: number }> = ({ trk, from, src, region, k = 1.5 }) => {
  const f = useCurrentFrame();
  const q = trk.quads[Math.min(trk.quads.length - 1, from + f)].map(([x, y]) => [x * k, y * k]);
  const w = 800, h = (w * region[3]) / region[2];
  return <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "0 0", transform: m3d(w, h, q), ...cropStyle(src, region, w), filter: "blur(2.2px) brightness(0.93) saturate(0.9)", boxShadow: "0 0 60px rgba(180,200,230,0.35)" }} />;
};

/* ---------------------------------------------------------------- labels that leave the screen and scatter into the room */
const CHIPS: [string, string, number, number][] = [["Hours", "hours", 980, 250], ["Leave", "leave", 1380, 420], ["Visas", "visas", 760, 560], ["Bank details", "bank", 1240, 700], ["Loans", "loans", 520, 330], ["Sign-offs", "sign", 1500, 190]];
export const Chips: React.FC<{ t0: number; ox: number; oy: number; line?: string; farAt?: number; goneAt?: number }> = ({ t0, ox, oy, line = "o5_0", farAt = 10.1, goneAt = 10.9 }) => {
  const t = useT() + t0;                                    // film time
  const v = React.useContext(VoCtx);
  const gone = p(t, goneAt, 0.5, "in");
  return (
    <>
      {CHIPS.map(([label, w, x, y], i) => {
        const at = wordIn(v, line, w), k = p(t, at - 0.05, 0.6), drift = t - at;
        const far = p(t, farAt, 0.9, "io");                  // "each in a different place": they pull apart
        const cx = lerp(ox, x, k) + Math.sin(drift * 0.9 + i) * 10 + (x - 960) * 0.28 * far, cy = lerp(oy, y, k) + Math.cos(drift * 0.7 + i * 2) * 8 + (y - 480) * 0.3 * far;
        return (
          <div key={label} style={{ position: "absolute", left: cx, top: cy, transform: `translate(-50%,-50%) scale(${lerp(0.25, 1, k) + drift * 0.01}) rotate(${(i % 2 ? 1 : -1) * (2.5 - k * 2.5) + Math.sin(drift + i) * 0.6}deg)`, opacity: (t >= at - 0.05 ? k : 0) * (1 - gone), filter: ((1 - k) * 8 + gone * 10) > 0.05 ? `blur(${(1 - k) * 8 + gone * 10}px)` : undefined, fontFamily: FONT, fontSize: 54, fontWeight: 600, letterSpacing: -1.2, color: C.ink, background: "rgba(244,246,248,0.94)", borderRadius: 16, padding: "14px 30px", boxShadow: "0 24px 70px rgba(0,0,0,0.5)", whiteSpace: "nowrap" }}>{label}</div>
        );
      })}
    </>
  );
};

/* ---------------------------------------------------------------- the figure */
export const Counter: React.FC<{ line?: string; t0?: number }> = ({ line = "o7_0", t0 = 14.0 }) => {
  const t = useT();
  const k = p(t, 0.05, 0.75, "out"), v = 933730.94 * k;
  const s = v.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), [a, b] = s.split(".");
  const lock = p(t, 0.8, 0.25);
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 45%, rgba(201,204,209,0.12) 0%, rgba(201,204,209,0) 70%)", transform: `scale(${1 + t * 0.05})` }} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 150 + i * 130 + ((t * 90) % 130), height: 1, background: C.hair, opacity: 0.5 }} />)}
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", fontFamily: FONT, fontSize: 30, letterSpacing: 6, color: C.g5, fontWeight: 500, opacity: p(t, 0, 0.2) }}>OCTOBER · NET PAY</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 320, textAlign: "center", fontFamily: FONT, fontFeatureSettings: NUMS, color: C.paper, transform: `scale(${lerp(0.9, 1, p(t, 0, 0.3)) + lock * 0.03 + t * 0.012})`, filter: ((1 - k) * 5) > 0.05 ? `blur(${(1 - k) * 5}px)` : undefined }}>
        <span style={{ fontSize: 60, fontWeight: 500, color: C.g5, marginRight: 22, verticalAlign: "top", position: "relative", top: 40 }}>AED</span>
        <span style={{ fontSize: 300, fontWeight: 500, letterSpacing: -10 }}>{a}</span><span style={{ fontSize: 120, fontWeight: 500, color: C.g3 }}>.{b}</span>
      </div>
      <div style={{ position: "absolute", left: W / 2 - 620 * lock, width: 1240 * lock, top: 700, height: 6, borderRadius: 3, background: C.warm }} />
      <Words line={line} y={770} size={96} center hot="this" t0={t0} />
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
export const Fly: React.FC<{ t0: number; list?: [string, string, Region][]; stops?: number[]; gridAt?: number; arAt?: number }> = ({ t0, list = FLY, stops = STOPS, gridAt = 21.75, arAt }) => {
  const FLY_ = list, STOPS_ = stops;
  const t = useT() + t0;
  const D = 1700, P = 1150;
  let cam = -1400;                                           // camera depth
  for (let i = 0; i < STOPS_.length; i++) { const a = i ? STOPS_[i - 1] : t0, z0 = i ? (i - 1) * D - 240 : -1400; if (t >= a) cam = lerp(z0, i * D - 240, p(t, a, STOPS_[i] - a, "io")); }
  cam += (t - t0) * 9;                                      // never at rest
  const grid = p(t, gridAt, 0.7, "snap"), gout = p(t, gridAt - 0.15, 0.3, "in");
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 65% at 50% 40%, rgba(201,204,209,0.13) 0%, rgba(201,204,209,0) 72%)", transform: `scale(${1 + (t - t0) * 0.02})` }} />
      {[...Array(9)].map((_, i) => { const d = ((i * 600 - cam * 0.5) % 5400 + 5400) % 5400, s = P / (P + d); return <div key={i} style={{ position: "absolute", left: W / 2 - 1500 * s, width: 3000 * s, top: H / 2 + 520 * s, height: 1.5, background: C.hair, opacity: 0.9 * (1 - gout) * Math.min(1, d / 300) }} />; })}
      {FLY_.map((_, i) => i).reverse().map((i) => {
        const [label, src, region] = FLY_[i];
        const d = i * D - cam; if (d < -105 || d > 7000) return null;
        const s = P / (P + d), side = i % 2 ? 1 : -1, pw = 1320, ph = (pw * region[3]) / region[2];
        const near = Math.max(0, Math.min(1, (150 - d) / 250)), far = Math.min(1, d / 4200), lab = Math.max(0, Math.min(1, (1500 - d) / 500));
        return (
          <div key={i} style={{ position: "absolute", left: W / 2, top: H / 2 - 20, transform: `translate(${side * (300 + near * 900) * s}px, ${(i % 3 - 1) * 40 * s}px) scale(${s}) rotateY(${-side * 13}deg) rotateX(3deg)`, opacity: (1 - near) * (1 - far * 0.75) * (1 - gout), filter: (far * 6) > 0.05 ? `blur(${far * 6}px)` : undefined }}>
            <div style={{ position: "absolute", left: -pw / 2, top: -ph / 2, width: pw, height: ph, borderRadius: 26, backgroundColor: "#fff", ...cropStyle(src, region, pw), boxShadow: "0 60px 160px rgba(0,0,0,0.6), 0 0 0 1.5px rgba(255,255,255,0.14)" }} />
            <div style={{ position: "absolute", left: side > 0 ? -pw / 2 - 30 : undefined, right: side < 0 ? -pw / 2 - 30 : undefined, top: -ph / 2 - 150, transform: side > 0 ? "translateX(-100%)" : "translateX(100%)", fontFamily: FONT, fontSize: 150, fontWeight: 600, letterSpacing: -5, color: C.paper, whiteSpace: "nowrap", textShadow: "0 10px 60px rgba(0,0,0,0.6)", opacity: lab }}>{label}</div>
          </div>
        );
      })}
      {/* the wall: all eight at once */}
      {grid > 0 ? FLY_.map(([label, src, region], i) => {
        const k = p(t, gridAt + i * 0.04, 0.6, "snap"), col = i % 4, row = Math.floor(i / 4), pw = 400, ph = (pw * region[3]) / region[2];
        const x = 130 + col * 420, y = 150 + row * 290, z = 1 + (t - gridAt) * 0.014;
        return (
          <div key={label} style={{ position: "absolute", left: x, top: y, width: pw, opacity: k, transform: `translateY(${(1 - k) * 120}px) scale(${lerp(1.5, 1, k) * z}) rotateX(${(1 - k) * 25}deg)`, filter: ((1 - k) * 12) > 0.05 ? `blur(${(1 - k) * 12}px)` : undefined, transformOrigin: "50% 50%" }}>
            <div style={{ width: pw, height: ph, borderRadius: 12, backgroundColor: "#fff", ...cropStyle(src, region, pw), boxShadow: "0 30px 80px rgba(0,0,0,0.55)" }} />
            <div style={{ marginTop: 12, fontFamily: FONT, fontSize: 24, fontWeight: 500, color: C.g3, letterSpacing: 0.4 }}>{label}</div>
          </div>
        );
      }) : null}
      {gridAt < 900 ? <div style={{ position: "absolute", left: 0, right: 0, top: 800, opacity: grid }}><Words line="o9_2" y={0} size={110} center hot="explained" t0={t0} /></div> : null}
      {(() => { const ar = arAt ?? wordAt("o9_1", "in"); return <div style={{ position: "absolute", left: 0, right: 0, top: 56, textAlign: "center", fontFamily: FONT, fontSize: 40, fontWeight: 500, color: C.g3, letterSpacing: 1, opacity: p(t, ar - 0.05, 0.4) * (1 - gout) }}>العربية · English</div>; })()}
      <div style={{ position: "absolute", right: 110, bottom: 40, fontFamily: FONT, fontSize: 22, color: C.g7 }}>Sample data · Zarqan Demo Bank</div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 78% 78% at 50% 50%, rgba(0,0,0,0) 58%, rgba(4,6,9,0.5) 100%)" }} />
      <Grain />
    </AbsoluteFill>
  );
};


/* ---------------------------------------------------------------- a real screen as a plane in depth: on ink, or in the room over footage */
type PS = { src: string; region?: Region; kicker?: string; head: string[]; bg?: string; bgFrom?: number; side?: 1 | -1; later?: { src: string; at: number; region?: Region }; mark?: Region; len: number };
const DEF: Region = [232, 150, 1000, 625];
export const PlaneShot: React.FC<PS> = ({ src, region = DEF, kicker, head, bg, bgFrom = 0, side = 1, later, mark, len }) => {
  const f = useCurrentFrame(), t = f / F30, dir = React.useContext(DirCtx);
  const swap = later && t >= later.at, s2 = swap ? later!.src : src, r = swap && later!.region ? later!.region : region;
  const ent = p(t, 0.1, 0.66, "io"), k = t / (len / F30);
  const pw = 1060, ph = Math.min(700, (pw * r[3]) / r[2]), w2 = (ph * r[2]) / r[3] < pw ? (ph * r[2]) / r[3] : pw;
  const cx = side > 0 ? W - 110 - w2 / 2 : 110 + w2 / 2, cy = H / 2 + 6;
  const ry = -side * (lerp(34, 13, ent) - k * 9), blur = 0;
  const sp = swap ? p(t, later!.at, 0.3) : 1;
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: "hidden" }}>
      {bg ? (<>
        <AbsoluteFill style={{ transform: `scale(${1.1 + k * 0.07})`, transformOrigin: side > 0 ? "25% 45%" : "75% 45%" }}>
          <OffthreadVideo src={staticFile(`${dir}/${bg}.mp4`)} startFrom={bgFrom} muted style={{ width: W, height: H, objectFit: "cover", filter: "contrast(1.06) saturate(0.85) brightness(0.72)" }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: `linear-gradient(${side > 0 ? 90 : 270}deg, rgba(11,15,20,0.78) 0%, rgba(11,15,20,0.35) 55%, rgba(11,15,20,0.55) 100%)` }} />
      </>) : (<>
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 65% at ${side > 0 ? 68 : 32}% 45%, rgba(201,204,209,0.14) 0%, rgba(201,204,209,0) 72%)`, transform: `scale(${1 + k * 0.08})` }} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <div key={i} style={{ position: "absolute", top: 0, bottom: 0, left: ((i * 300 - t * 70 * side) % 2400 + 2400) % 2400 - 240, width: 1, background: C.hair, opacity: 0.45 }} />)}
      </>)}
      <div style={{ position: "absolute", inset: 0, perspective: 1900, perspectiveOrigin: `${side > 0 ? 30 : 70}% 50%` }}>
        <div style={{ position: "absolute", left: cx - w2 / 2, top: cy - ph / 2, width: w2, height: ph, transform: `translateX(${side * (1 - ent) * 520}px) translateZ(${lerp(-260, 0, ent) + k * 120}px) rotateY(${ry}deg) rotateX(${lerp(9, 3.5, ent) - k * 1.5}deg)`, filter: blur > 0.6 ? `blur(${blur}px)` : undefined, opacity: Math.min(1, ent * 2.5) }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 24, overflow: "hidden", backgroundColor: "#fff", boxShadow: "0 70px 180px rgba(0,0,0,0.65), 0 0 0 1.5px rgba(255,255,255,0.16)" }}>
            <div style={{ position: "absolute", inset: 0, ...cropStyle(s2, r, w2), opacity: swap ? sp : 1, transform: `translateY(${-k * 26}px) scale(${1 + k * 0.03})`, transformOrigin: "0 0" }} />
            {swap ? <div style={{ position: "absolute", inset: 0, ...cropStyle(src, region, w2), opacity: 1 - sp }} /> : null}
            {mark ? <div style={{ position: "absolute", left: ((mark[0] - r[0]) * w2) / r[2], top: ((mark[1] - r[1]) * w2) / r[2], width: ((mark[2] * w2) / r[2]) * p(t, 0.55, 0.5, "io"), height: (mark[3] * w2) / r[2], background: "rgba(240,182,90,0.26)", borderBottom: `4px solid ${C.warm}` }} /> : null}
            <div style={{ position: "absolute", left: 0, right: 0, top: `${(k * 130) - 15}%`, height: 90, background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.5) 50%, rgba(255,255,255,0) 100%)", opacity: 0.35 }} />
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: side > 0 ? 110 : undefined, right: side < 0 ? 110 : undefined, width: W - w2 - 300, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", fontFamily: FONT, color: C.paper, textAlign: side > 0 ? "left" : "right" }}>
        {kicker ? <div style={{ fontSize: 26, letterSpacing: 5, textTransform: "uppercase", color: C.warm, fontWeight: 500, marginBottom: 22, opacity: p(t, 0.05, 0.3) }}>{kicker}</div> : null}
        {head.map((ln, i) => { const q = p(t, 0.06 + i * 0.09, 0.32); return <div key={i} style={{ fontSize: 92, fontWeight: 600, lineHeight: 1.03, letterSpacing: -3, opacity: q, transform: `translateX(${(1 - q) * -side * 60}px) scale(${1 + t * 0.006})`, transformOrigin: side > 0 ? "0 50%" : "100% 50%", filter: ((1 - q) * 10) > 0.05 ? `blur(${(1 - q) * 10}px)` : undefined, textShadow: "0 8px 50px rgba(0,0,0,0.6)" }}>{ln}</div>; })}
      </div>
      <div style={{ position: "absolute", right: side > 0 ? 110 : undefined, left: side < 0 ? 110 : undefined, bottom: 40, fontFamily: FONT, fontSize: 22, color: C.g5 }}>Sample data · Zarqan Demo Bank</div>
      <Grain />
    </AbsoluteFill>
  );
};
export const Num: React.FC<{ value: number; kicker: string; sub?: string }> = ({ value, kicker, sub }) => {
  const t = useT(), k = p(t, 0.03, 0.6, "out"), lock = p(t, 0.65, 0.25);
  const [a, b] = (value * k).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).split(".");
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 45%, rgba(201,204,209,0.13) 0%, rgba(201,204,209,0) 70%)", transform: `scale(${1 + t * 0.05})` }} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 150 + i * 130 + ((t * 90) % 130), height: 1, background: C.hair, opacity: 0.5 }} />)}
      <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", fontFamily: FONT, fontSize: 30, letterSpacing: 6, color: C.warm, fontWeight: 500, opacity: p(t, 0, 0.2) }}>{kicker}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, textAlign: "center", fontFamily: FONT, fontFeatureSettings: NUMS, color: C.paper, transform: `scale(${lerp(0.9, 1, p(t, 0, 0.3)) + lock * 0.03 + t * 0.012})`, filter: ((1 - k) * 5) > 0.05 ? `blur(${(1 - k) * 5}px)` : undefined }}>
        <span style={{ fontSize: 60, fontWeight: 500, color: C.g5, marginRight: 22, verticalAlign: "top", position: "relative", top: 40 }}>AED</span>
        <span style={{ fontSize: 290, fontWeight: 500, letterSpacing: -10 }}>{a}</span><span style={{ fontSize: 116, fontWeight: 500, color: C.g3 }}>.{b}</span>
      </div>
      <div style={{ position: "absolute", left: W / 2 - 560 * lock, width: 1120 * lock, top: 730, height: 6, borderRadius: 3, background: C.warm }} />
      {sub ? <div style={{ position: "absolute", left: 0, right: 0, top: 780, textAlign: "center", fontFamily: FONT, fontSize: 44, fontWeight: 500, color: C.g3, opacity: p(t, 0.5, 0.3) }}>{sub}</div> : null}
      <div style={{ position: "absolute", right: 110, bottom: 40, fontFamily: FONT, fontSize: 22, color: C.g5 }}>Sample data · Zarqan Demo Bank</div>
      <Grain />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- the body: each shot starts on a spoken word */
const at = (line: string, w?: string, lead = 0.14) => Math.round(((w ? wordAt(line, w) : (vo as any).lines.find((x: any) => x.id === line).words[0].s) - lead) * F30);
type Sh = [number, (len: number) => React.ReactNode];
const foot = (file: string, from: number, text?: string, ta = 0.1, opt: any = {}) => (len: number) => <Shot file={file} from={from} len={len} {...opt}>{text ? <Slam text={text} at={ta} size={opt.size ?? 220} y={opt.y ?? 400} x={opt.x ?? 130} sub={opt.sub} /> : null}</Shot>;
const pl = (o: Omit<PS, "len">) => (len: number) => <PlaneShot {...o} len={len} />;
const BODY: Sh[] = [
  [OPEN, foot("F10b_take2", 30, "People.", 0.3, { whip: -1 })],
  [at("p1_0", "one"), pl({ src: "x-people", kicker: "People", head: ["One record", "for each person."], side: 1 })],
  [at("p1_1"), pl({ src: "person-aisha", kicker: "Leave · Documents · Visas", head: ["Tracked", "before they", "expire."], bg: "F10a_take1", bgFrom: 20, side: -1 })],
  [at("p1_1", "tracked"), pl({ src: "x-exec", region: [240, 760, 900, 150], kicker: "Before it is late", head: ["Visa expires", "in 12 days."], side: 1 })],
  [at("p1_2"), pl({ src: "w8-recruit-board", region: [255, 300, 760, 440], kicker: "Hiring", head: ["Stage", "by stage."], side: -1 })],
  [at("p1_2", "against"), pl({ src: "x-hiring-budget", region: [240, 520, 1000, 330], kicker: "Hiring budget", head: ["Against", "a budget."], side: 1 })],
  [at("p1_3"), pl({ src: "w8-okr-dashboard", region: [255, 200, 760, 420], kicker: "Objectives", head: ["Objectives."], bg: "F09_take1", bgFrom: 30, side: -1 })],
  [at("p1_3", "learning"), pl({ src: "w8-learning-cat", kicker: "Learning", head: ["Learning,", "from the", "first day."], side: 1 })],
  [at("p2_0") - 48, foot("F17_take2", 40, "Payday.", 1.6, { whip: -1, ox: 20, oy: 25, z0: 1.25, z1: 1.42, x: 700, y: 420, size: 300 })],
  [at("p2_0", "one"), () => <Num value={933730.94} kicker="OCTOBER · NET PAY" sub="One figure." />],
  [at("p2_1"), pl({ src: "L1-fix", region: [110, 548, 770, 350], kicker: "Before anyone signs", head: ["What is", "missing", "is found."], side: 1, later: { src: "L3-iban-filled", at: 1.5 } })],
  [at("p2_2"), pl({ src: "w8-intel-fraud", region: [258, 566, 640, 304], kicker: "Payroll checks", head: ["A second", "look."], bg: "F05b_take2", bgFrom: 30, side: -1, mark: [276, 584, 250, 26] })],
  [at("p2_3"), foot("F09_take2", 30, "Why is it this number?", 0.12, { size: 130, y: 760, dark: 0.35 })],
  [at("p2_3", "the"), pl({ src: "home", region: [880, 296, 540, 356], kicker: "The answer, on the page", head: ["Who left.", "Who joined.", "What changed."], side: 1, mark: [896, 462, 250, 30] })],
  [at("p2_4"), pl({ src: "w8-desk-cashflow", region: [255, 195, 960, 330], kicker: "Cash-flow forecast", head: ["The cash", "to cover it,", "checked."], side: -1 })],
  [at("p2_5"), pl({ src: "L8-signed", region: [940, 372, 380, 174], kicker: "Two people, every time", head: ["One signs off.", "Another", "releases."], side: 1 })],
  [at("p2_6"), pl({ src: "x-payrun", region: [240, 380, 900, 420], kicker: "Where your bank’s channel is connected", head: ["The salary", "file is sent."], side: -1 })],
  [at("p2_6", "over") + 16, foot("F24a_take1", 40, undefined, 0, { whip: -1 })],
  [at("p3_0") - 6, foot("F14b_take1", 60, "When someone leaves", 0.25, { size: 130, y: 780 })],
  [at("p3_0", "settlement"), pl({ src: "x-settlement", region: [300, 150, 1100, 640], kicker: "Final settlement", head: ["Its working,", "line by line."], side: 1 })],
  [at("p3_1"), pl({ src: "w8-labourrules", kicker: "Labour rules", head: ["Reminders,", "raised."], side: -1 })],
  [at("p3_2"), pl({ src: "w8-desk-access", region: [255, 435, 760, 450], kicker: "Access review for leavers", head: ["Every system,", "until it is", "closed."], bg: "F13_take2", bgFrom: 20, side: 1 })],
  [at("p4_0") - 30, foot("F02c_take1", 60, "Your books follow.", 1.05, { size: 190, y: 420 })],
  [at("p4_0", "payroll"), pl({ src: "L10-journal-pr", region: [240, 160, 600, 300], kicker: "Journal PR-0001", head: ["Payroll", "posts itself."], side: 1 })],
  [at("p4_1"), pl({ src: "x-bills", kicker: "Supplier bills", head: ["A second", "person", "signs off."], side: -1 })],
  [at("p4_2"), pl({ src: "x-payments", kicker: "Supplier payments", head: ["In batches", "someone else", "signs off."], side: 1 })],
  [at("p4_3"), pl({ src: "w8-tax-vat", region: [255, 190, 760, 400], kicker: "VAT return", head: ["The workings,", "prepared."], side: -1 })],
  [at("p4_4"), pl({ src: "x-parallel", kicker: "Parallel run", head: ["Beside", "your current", "system."], bg: "F27_take2", bgFrom: 20, side: 1 })],
  [at("p4_4", "with"), pl({ src: "x-parallel", region: [232, 560, 1000, 330], kicker: "Parallel run", head: ["Every", "difference", "explained."], side: -1 })],
  [at("p5_0") - 6, pl({ src: "w8-crm-pipeline", region: [262, 470, 760, 420], kicker: "Client pipeline", head: ["Stage.", "Value.", "Chance."], bg: "F10a_take1", bgFrom: 70, side: 1 })],
  [at("p5_1"), () => <Num value={380550} kicker="WEIGHTED FORECAST" sub="A figure you can explain." />],
  [at("p5_2"), pl({ src: "x-quote", kicker: "Quotation Q-S01", head: ["Waits for", "a second", "person."], side: -1 })],
  [at("p6_0") - 30, foot("F01_take1", 60, "For the board", 0.9, { size: 170, y: 430 })],
  [at("p6_0", "one"), pl({ src: "x-exec", kicker: "Executive dashboard", head: ["One view."], side: 1 })],
  [at("p6_1"), pl({ src: "x-variance", kicker: "Variance", head: ["What changed,", "and why."], side: -1 })],
  [at("p6_2"), pl({ src: "w8-rep-builder", region: [262, 300, 700, 420], kicker: "Report builder", head: ["The report", "you were", "asked for."], side: 1 })],
  [at("p6_3"), pl({ src: "w8-assist", region: [205, 300, 800, 430], kicker: "Assistant", head: ["Each answer", "names its", "rule."], side: -1 })],
  [at("p6_4"), pl({ src: "x-audit", kicker: "Audit trail", head: ["Every change", "leaves a trail."], side: 1 })],
  [at("p6_5"), pl({ src: "x-exec-hide", region: [240, 250, 1180, 260], kicker: "Access by role", head: ["Each person", "sees only", "their own."], side: -1 })],
  [at("p6_5", "allows") + 14, pl({ src: "x-home-ar", region: [0, 96, 1224, 765], kicker: "العربية · English", head: ["Arabic", "and English."], side: 1 })],
  [at("p7_0") - 40, foot("F31a_take2", 75, undefined, 0, { whip: -1 })],
  [at("p7_0") - 2, (len) => <Shot file="F31b_take1" from={50} len={len}><div style={{ position: "absolute", left: 0, top: 0 }}><Words line="p7_0" y={420} size={120} x={130} hot="keeping" t0={(at("p7_0") - 2) / F30} /></div></Shot>],
  [at("p7_1") - 8, (len) => <Wordmark end len={(len / F30) * 1.25} />],
];

/* ---------------------------------------------------------------- the film */
const S = (a: number, b: number, el: React.ReactNode) => <Sequence key={a} from={a} durationInFrames={b - a}>{el}</Sequence>;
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
    {S(510, OPEN, <Fly t0={17.0} />)}
    {BODY.map(([a, el], i) => { const b = i + 1 < BODY.length ? BODY[i + 1][0] : FAST_FRAMES; return S(a, b, el(b - a)); })}
    {audio ? (<><Audio src={staticFile("main/vo_fast.wav")} /><Audio src={staticFile("main/music.wav")} volume={(f) => 0.8 * Math.min(1, f / 10) * Math.min(1, (FAST_FRAMES - f) / 45)} /></>) : null}
  </AbsoluteFill>
);
