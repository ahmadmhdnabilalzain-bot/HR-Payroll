import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, Grain } from "../main/parts";
import { LETTERS, WM_W, WM_H, WM_BASE } from "./wm";

/* The logo reveal (direction A, the line of light), third build after a cold critique.
 * Sting 150 frames at 30; bug 45. One SVG, so every layer shares one geometry and nothing can sit out of register.
 *   0.15-2.00  two lines of light travel in, one ease each, a hot tip locked to each line; they meet at the centre on frame 60
 *   2.00       the flash peaks on the meeting frame and decays over ten frames
 *   2.00-2.60  the letters rise out of the light from the centre outwards, behind a soft-edged opening
 *   2.40-3.20  Mubin gains weight, light to bold (the same outline, eroded and released)
 *   2.30-3.10  one sweep of light across the letters; a second, slow one during the hold
 *   2.20-3.40  the reflection forms on the floor, softer with distance
 *   2.90       the brand line, on the third note                                                         */
const io = Easing.inOut(Easing.cubic), out = Easing.out(Easing.cubic);
const pr = (t: number, a: number, d: number, e = out) => e(interpolate(t, [a, a + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
export const STING = 150, BUG = 45;
const PAPER = "#f4f6f8", HOT = "#fff3dc";
export const Sting: React.FC<{ lang?: "en" | "ar"; bug?: boolean; cta?: boolean; audio?: boolean }> = ({ lang = "en", bug = false, cta = false, audio = true }) => {
  const { width: W, height: H } = useVideoConfig(), tall = H > W;
  const f = useCurrentFrame(), t = f / 30 + (bug ? 1.7 : 0);
  const w = tall ? 800 : 900, s = w / WM_W, cx = W / 2, cy = tall ? H * 0.44 : 500;
  const x0 = cx - w / 2, y0 = cy - (WM_H * s) / 2, ly = y0 + WM_H * s + 26, fl = ly + 44;     // name box, line, floor
  const travel = pr(t, 0.15, 1.85, io), flash = t < 2 ? 0 : Math.exp(-(t - 2) / 0.2), lit = pr(t, 2.0, 0.5);
  const open = pr(t, 2.0, 0.55, io), weight = pr(t, 2.4, 0.8, io), settle = pr(t, 2.2, 1.2, io);
  const half = (side: 1 | -1) => { const ex = side > 0 ? Math.min(-40, cx - w * 0.98) : Math.max(W + 40, cx + w * 0.98); return `M ${ex} ${ly - 120} C ${cx - side * w * 0.78} ${ly - 70}, ${cx - side * w * 0.6} ${ly}, ${cx - side * w * 0.44} ${ly} L ${cx} ${ly}`; };
  const sweep = (a: number, d: number) => interpolate(t, [a, a + d], [-0.25, 1.25], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: io });
  const s1 = sweep(2.3, 0.8), s2 = sweep(3.5, 1.4);
  const letters = (mirror = false) => LETTERS.map((L, i) => {
    const rank = Math.abs(L.x - WM_W / 2) / (WM_W / 2), a = 2.0 + rank * 0.22, k = pr(t, a, 0.42), o = pr(t, a, 0.28);
    const g = Math.round(255 * o);
    return <path key={i} d={L.d} transform={`translate(0 ${WM_BASE + (1 - k) * 90})`} fill={`rgb(${g},${g},${g})`} stroke="#000" strokeWidth={L.bold ? 44 * (1 - weight) : 0} strokeLinejoin="round" />;
  });
  const line = lang === "ar" ? "كل شيء في مكانه. كل شيء في انسياب." : "Everything in its place. Everything in flow.";
  const call = lang === "ar" ? "احجز اجتماعًا معنا." : "Book a meeting with us.";
  const tf = lang === "ar" ? '"IBM Plex Sans Arabic", ' + FONT : FONT;
  const ow = WM_W * (0.02 + 1.2 * open), soft = 520;                                             // the opening, in wordmark units
  return (
    <AbsoluteFill style={{ backgroundColor: "#07090d" }}>
      <AbsoluteFill style={{ transform: `scale(${1 + 0.045 * (f / (bug ? BUG : STING))})`, transformOrigin: `50% ${(cy / H) * 100}%` }}>
        <svg width={W} height={H} style={{ position: "absolute", overflow: "visible" }}>
          <defs>
            <filter id="b1" x="-30%" y="-600%" width="160%" height="1300%"><feGaussianBlur stdDeviation="9" /></filter>
            <filter id="b2" x="-30%" y="-900%" width="160%" height="1900%"><feGaussianBlur stdDeviation="34" /></filter>
            <filter id="rb" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="30 46" /></filter>
            <radialGradient id="pool"><stop offset="0" stopColor="#F0B65A" stopOpacity="0.9" /><stop offset="0.35" stopColor="#F0B65A" stopOpacity="0.35" /><stop offset="0.7" stopColor="#F0B65A" stopOpacity="0.08" /><stop offset="1" stopColor="#F0B65A" stopOpacity="0" /></radialGradient>
            <radialGradient id="room"><stop offset="0" stopColor="#c9ccd1" stopOpacity="0.2" /><stop offset="0.5" stopColor="#c9ccd1" stopOpacity="0.07" /><stop offset="1" stopColor="#c9ccd1" stopOpacity="0" /></radialGradient>
            <linearGradient id="floor" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#c9ccd1" stopOpacity="0.08" /><stop offset="0.6" stopColor="#c9ccd1" stopOpacity="0" /></linearGradient>
            <linearGradient id="hair" x1="0" x2="1"><stop offset="0" stopColor="#c9ccd1" stopOpacity="0" /><stop offset="0.5" stopColor="#c9ccd1" stopOpacity="0.5" /><stop offset="1" stopColor="#c9ccd1" stopOpacity="0" /></linearGradient>
            {([1, -1] as const).map((sd) => <linearGradient key={sd} id={`ln${sd}`} gradientUnits="userSpaceOnUse" x1={sd > 0 ? 0 : W} x2={cx} y1="0" y2="0"><stop offset="0" stopColor="#F0B65A" stopOpacity="0" /><stop offset="0.45" stopColor="#F0B65A" /><stop offset="1" stopColor={HOT} /></linearGradient>)}
            <linearGradient id="wipe" gradientUnits="userSpaceOnUse" x1={WM_W / 2 - ow / 2 - soft} x2={WM_W / 2 + ow / 2 + soft} y1="0" y2="0">
              <stop offset="0" stopColor="#000" /><stop offset={soft / (ow + 2 * soft)} stopColor="#fff" /><stop offset={1 - soft / (ow + 2 * soft)} stopColor="#fff" /><stop offset="1" stopColor="#000" />
            </linearGradient>
            <linearGradient id="refl" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={WM_H} y2={WM_H * (1 - 0.3 - 0.5 * settle)}><stop offset="0" stopColor="#fff" stopOpacity="0.2" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
            {[["sw1", s1, 0.95], ["sw2", s2, 0.4]].map(([id, v, o]) => <linearGradient key={id as string} id={id as string} gradientUnits="userSpaceOnUse" x1={(v as number) * WM_W - 700} x2={(v as number) * WM_W + 700} y1="0" y2="300"><stop offset="0" stopColor={HOT} stopOpacity="0" /><stop offset="0.5" stopColor={HOT} stopOpacity={o as number} /><stop offset="1" stopColor={HOT} stopOpacity="0" /></linearGradient>)}
            <mask id="name" maskUnits="userSpaceOnUse" x={-200} y={-300} width={WM_W + 400} height={WM_H + 600}>{letters()}</mask>
            <mask id="opening" maskUnits="userSpaceOnUse" x={-1000} y={-400} width={WM_W + 2000} height={WM_H + 800}><rect x={-1000} y={-400} width={WM_W + 2000} height={WM_H + 800} fill="url(#wipe)" /></mask>
          </defs>
          {/* the room and the floor */}
          <ellipse cx={cx} cy={cy - 10} rx={tall ? W * 0.9 : W * 0.34} ry={tall ? H * 0.15 : H * 0.26} fill="url(#room)" opacity={0.3 + 0.7 * lit + 0.04 * Math.sin(t * 1.7)} />
          <rect x={0} y={fl} width={W} height={H - fl} fill="url(#floor)" opacity={pr(t, 0, 0.5)} />
          <rect x={cx - (W * 0.62) * pr(t, 0, 0.7, io)} y={fl - 1} width={W * 1.24 * pr(t, 0, 0.7, io)} height={1.5} fill="url(#hair)" />
          {/* the pool of light under the name: three falloffs, no flat edge */}
          <ellipse cx={cx} cy={ly} rx={w * (0.5 + 0.25 * flash)} ry={70 + 60 * flash} fill="url(#pool)" opacity={0.2 * lit + 0.8 * flash} />
          <ellipse cx={cx} cy={ly} rx={w * 0.9} ry={170} fill="url(#pool)" opacity={0.1 * lit + 0.25 * flash} />
          {/* the two lines, each with its tip */}
          {([1, -1] as const).map((sd) => (
            <g key={sd}>
              {(["b2", "b1", ""] as const).map((flt, i) => <path key={i} d={half(sd)} pathLength={1} fill="none" stroke={`url(#ln${sd})`} strokeWidth={i === 2 ? 2.6 : i === 1 ? 6 : 12} strokeLinecap="round" strokeDasharray={`${travel} 2`} filter={flt ? `url(#${flt})` : undefined} opacity={i === 2 ? 1 : 0.75} />)}
              {travel > 0.01 && t < 2.25 ? (["b2", "b1", ""] as const).map((flt, i) => <path key={"t" + i} d={half(sd)} pathLength={1} fill="none" stroke={HOT} strokeWidth={i === 2 ? 3.2 : i === 1 ? 9 : 20} strokeLinecap="round" strokeDasharray={`0 ${Math.max(0, travel - 0.045)} 0.045 2`} filter={flt ? `url(#${flt})` : undefined} opacity={(i === 2 ? 1 : 0.85) * (1 - pr(t, 2.0, 0.25))} />) : null}
            </g>
          ))}
          <ellipse cx={cx} cy={ly} rx={w * 0.36} ry={5} fill={HOT} filter="url(#b1)" opacity={flash} />
          {/* the reflection: the same letters, turned over on the floor, softer with distance */}
          <g transform={`translate(${x0} ${fl + 8 + WM_H * s}) scale(${s} ${-s})`} filter="url(#rb)" opacity={settle}>
            <g mask="url(#opening)"><rect x={-200} y={-300} width={WM_W + 400} height={WM_H + 600} fill="url(#refl)" mask="url(#name)" /></g>
          </g>
          {/* the name */}
          <g transform={`translate(${x0} ${y0}) scale(${s})`}>
            <g mask="url(#opening)">
              <rect x={-200} y={-300} width={WM_W + 400} height={WM_H + 600} fill={PAPER} mask="url(#name)" />
              <rect x={-200} y={-300} width={WM_W + 400} height={WM_H + 600} fill="url(#sw1)" mask="url(#name)" />
              <rect x={-200} y={-300} width={WM_W + 400} height={WM_H + 600} fill="url(#sw2)" mask="url(#name)" />
            </g>
          </g>
          {/* motes of light */}
          {[...Array(16)].map((_, i) => { const x = cx + Math.sin(i * 12.9898) * w * 0.66, life = (t * (0.11 + (i % 5) * 0.03) + i * 0.37) % 1, y = ly + 16 - life * (150 + (i % 4) * 44); return <circle key={i} cx={x} cy={y} r={1.4 + (i % 3) * 0.7} fill="#ffe9c2" opacity={lit * Math.sin(life * Math.PI) * (0.12 + (i % 4) * 0.05)} />; })}
        </svg>
        {bug ? null : (<>
          <div style={{ position: "absolute", left: tall ? 70 : 40, right: tall ? 70 : 40, top: fl + (tall ? 180 : 138), textAlign: "center", direction: lang === "ar" ? "rtl" : "ltr", fontFamily: tf, fontSize: tall ? 46 : 40, color: C.g3, letterSpacing: lang === "ar" ? 0 : -0.3, opacity: pr(t, 2.9, 0.55, io), transform: `translateY(${(1 - pr(t, 2.9, 0.55)) * 12}px)` }}>{line}</div>
          {cta ? <div style={{ position: "absolute", left: 40, right: 40, top: fl + (tall ? 290 : 222), textAlign: "center", direction: lang === "ar" ? "rtl" : "ltr", fontFamily: tf, fontSize: tall ? 42 : 34, fontWeight: 500, color: C.paper, opacity: pr(t, 3.6, 0.6, io) }}>{call}</div> : null}
        </>)}
      </AbsoluteFill>
      <Grain />
      {audio ? <Audio src={staticFile(bug ? "main/bug.wav" : "main/sting.wav")} /> : null}
    </AbsoluteFill>
  );
};
