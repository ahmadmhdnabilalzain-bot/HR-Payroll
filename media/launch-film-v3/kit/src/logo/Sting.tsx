import React from "react";
import { AbsoluteFill, Audio, Img, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, Grain } from "../main/parts";
import { WM_VIEW, WM_MUBIN, WM_FLOW } from "./wm";

/* The logo reveal (direction A, the line of light). Sting: 150 frames at 30. Bug: 45 frames.
 * 0.0-0.8 the floor comes up · 0.8-2.0 a line of light travels in from both edges · 2.0 the lines meet and the
 * name is lit · 2.0-3.2 one sweep of light crosses the letters, the reflection settles · 3.2-5.0 the brand line.
 * The end frame is the approved still. No CSS filters on moving layers: blur lives inside the SVG only. */
const io = Easing.inOut(Easing.cubic), out = Easing.out(Easing.cubic);
const pr = (t: number, a: number, d: number, e = out) => e(interpolate(t, [a, a + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
const WM = "brand/mubinflow-wordmark-paper.svg";
export const STING = 150, BUG = 45;
export const Sting: React.FC<{ lang?: "en" | "ar"; bug?: boolean; cta?: boolean; audio?: boolean }> = ({ lang = "en", bug = false, cta = false, audio = true }) => {
  const { width: W, height: H } = useVideoConfig(), tall = H > W;
  const f = useCurrentFrame(), t = f / 30 + (bug ? 1.7 : 0);                      // the bug starts just before the meeting
  const w = tall ? 820 : 900, cx = W / 2, cy = tall ? H * 0.44 : 500, top = cy - w * 0.089, ly = cy + w * 0.107, fl = ly + 44;
  const travel = pr(t, 0.8, 1.2, io), hit = pr(t, 2.0, 0.22), open = pr(t, 1.98, 0.5, io), weight = pr(t, 2.15, 0.9, io), settle = pr(t, 2.0, 1.2, io), cool = pr(t, 3.2, 1.6, io) * 0.18;   // the line stays warm: the end frame is the approved still
  const d = `M -40 ${ly - 126} C ${W * 0.16} ${ly - 76}, ${W * 0.22} ${ly}, ${cx - w * 0.44} ${ly} L ${cx + w * 0.44} ${ly} C ${W * 0.78} ${ly}, ${W * 0.84} ${ly - 76}, ${W + 40} ${ly - 126}`;
  const len = W * 1.16, half = len / 2;
  const warm = `rgba(${Math.round(240 + 4 * cool)},${Math.round(182 + 64 * cool)},${Math.round(90 + 158 * cool)},1)`;
  const sweepX = interpolate(t, [2.05, 3.1], [-30, 130], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: io });
  const line = lang === "ar" ? "كل شيء في مكانه. كل شيء في انسياب." : "Everything in its place. Everything in flow.";
  const call = lang === "ar" ? "احجز اجتماعًا معنا." : "Book a meeting with us.";
  return (
    <AbsoluteFill style={{ backgroundColor: "#07090d" }}>
     <AbsoluteFill style={{ transform: `scale(${1 + 0.04 * (f / (bug ? BUG : STING))})`, transformOrigin: `50% ${(cy / H) * 100}%` }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse ${tall ? 95 : 60}% ${tall ? 28 : 45}% at 50% ${((cy - 10) / H) * 100}%, rgba(201,204,209,${0.05 + 0.11 * hit + 0.02 * Math.sin(t * 1.3)}) 0%, rgba(201,204,209,0) 70%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: fl, bottom: 0, background: "linear-gradient(180deg, rgba(201,204,209,0.07) 0%, rgba(201,204,209,0) 60%)", opacity: pr(t, 0, 0.8) }} />
      <div style={{ position: "absolute", left: `${50 - 50 * pr(t, 0.1, 0.9, io)}%`, right: `${50 - 50 * pr(t, 0.1, 0.9, io)}%`, top: fl - 1, height: 1.5, background: "linear-gradient(90deg, rgba(201,204,209,0) 0%, rgba(201,204,209,0.5) 50%, rgba(201,204,209,0) 100%)" }} />
      <svg width={W} height={H} style={{ position: "absolute" }}>
        <defs>
          <filter id="g1" x="-20%" y="-400%" width="140%" height="900%"><feGaussianBlur stdDeviation="14" /></filter>
          <filter id="g2" x="-20%" y="-400%" width="140%" height="900%"><feGaussianBlur stdDeviation="46" /></filter>
          <linearGradient id="lg" x1="0" x2="1"><stop offset="0" stopColor={warm} stopOpacity="0" /><stop offset="0.35" stopColor={warm} /><stop offset="0.5" stopColor="#fff3dc" /><stop offset="0.65" stopColor={warm} /><stop offset="1" stopColor={warm} stopOpacity="0" /></linearGradient>
        </defs>
        {(["g2", "g1", ""] as const).map((flt, i) => (
          <g key={i} filter={flt ? `url(#${flt})` : undefined} opacity={(i === 2 ? 1 : 0.8) * (1 - cool * (i === 2 ? 0.45 : 0.8))}>
            <path d={d} fill="none" stroke="url(#lg)" strokeWidth={i === 2 ? 3 - cool * 1.4 : 10} strokeDasharray={`${half * travel} ${len}`} />
            <path d={d} fill="none" stroke="url(#lg)" strokeWidth={i === 2 ? 3 - cool * 1.4 : 10} strokeDasharray={`0 ${len - half * travel} ${half * travel} ${len}`} />
          </g>
        ))}
        {travel > 0 && travel < 1 ? [0, 1].map((s) => { const x = s ? W + 40 - (W / 2 + 40) * travel : -40 + (W / 2 + 40) * travel; return <ellipse key={s} cx={x} cy={ly - 126 * Math.pow(1 - travel, 1.6)} rx={90} ry={7} fill="#fff3dc" filter="url(#g1)" opacity={0.9} />; }) : null}
        <ellipse cx={cx} cy={ly} rx={w * 0.5 * hit} ry={26} fill={warm} filter="url(#g2)" opacity={0.28 + (1 - settle) * 0.62} />
      </svg>
      <svg viewBox={WM_VIEW} width={w} style={{ position: "absolute", left: cx - w / 2, top: top + (1 - hit) * 8, overflow: "visible", transform: `scale(${1.03 - 0.03 * settle})` }}>
        <defs>
          <mask id="thin" maskUnits="userSpaceOnUse" x="-100" y="-100" width="5939" height="995"><g transform="translate(0,787)"><path d={WM_MUBIN} fill="#fff" stroke="#000" strokeWidth={62 * (1 - weight)} strokeLinejoin="round" /></g></mask>
          <clipPath id="open"><rect x={2869 - 2970 * open} y={-100} width={5940 * open} height={995} /></clipPath>
        </defs>
        <g clipPath="url(#open)" opacity={Math.min(1, hit * 1.4)}>
          <g mask="url(#thin)"><g transform="translate(0,787)"><path d={WM_MUBIN} fill="#f4f6f8" /></g></g>
          <g transform="translate(0,787)"><path d={WM_FLOW} fill="#f4f6f8" /></g>
        </g>
      </svg>
      <div style={{ position: "absolute", left: cx - w / 2, top, width: w, height: w * 0.178, WebkitMaskImage: `url(${staticFile(WM)})`, WebkitMaskSize: "100% auto", WebkitMaskRepeat: "no-repeat", background: `linear-gradient(105deg, rgba(255,243,220,0) ${sweepX - 12}%, rgba(255,243,220,0.95) ${sweepX}%, rgba(255,243,220,0) ${sweepX + 12}%)`, opacity: hit }} />
      <Img src={staticFile(WM)} style={{ position: "absolute", left: cx - w / 2, top: fl + 6, width: w, transform: "scaleY(-1)", opacity: 0.16 * settle, WebkitMaskImage: `linear-gradient(0deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0) ${30 + 55 * settle}%)` }} />
      {bug ? null : (<>
        <div style={{ position: "absolute", left: 40, right: 40, top: fl + (tall ? 150 : 118), textAlign: "center", direction: lang === "ar" ? "rtl" : "ltr", fontFamily: FONT, fontSize: tall ? 52 : 40, color: C.g3, letterSpacing: lang === "ar" ? 0 : -0.3, opacity: pr(t, 3.1, 0.8), transform: `translateY(${(1 - pr(t, 3.1, 0.8)) * 10}px)` }}>{line}</div>
        {cta ? <div style={{ position: "absolute", left: 40, right: 40, top: fl + (tall ? 270 : 200), textAlign: "center", direction: lang === "ar" ? "rtl" : "ltr", fontFamily: FONT, fontSize: tall ? 46 : 34, fontWeight: 500, color: C.paper, opacity: pr(t, 3.7, 0.8) }}>{call}</div> : null}
      </>)}
      {[...Array(14)].map((_, i) => { const x = cx + Math.sin(i * 12.9898) * w * 0.62, life = ((t * (0.12 + (i % 5) * 0.03) + i * 0.37) % 1), y = ly + 20 - life * (150 + (i % 4) * 40); return <div key={i} style={{ position: "absolute", left: x, top: y, width: 3 + (i % 3), height: 3 + (i % 3), borderRadius: 4, background: "#ffe9c2", opacity: hit * Math.sin(life * Math.PI) * (0.12 + (i % 4) * 0.05) }} />; })}
     </AbsoluteFill>
      <Grain />
      {audio ? <Audio src={staticFile(bug ? "main/bug.wav" : "main/sting.wav")} /> : null}
    </AbsoluteFill>
  );
};
