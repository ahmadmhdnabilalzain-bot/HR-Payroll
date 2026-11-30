import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, FONT, Grain, cropStyle } from "../main/parts";

/* Three directions for the logo reveal, each shown at its resolved frame. Stills only: the chosen one is built
 * as the animated sting. Ink, paper and grey, with the one warm accent. */
const WM = "brand/mubinflow-wordmark-paper.svg";
const Mark: React.FC<{ w: number; x: number; y: number; style?: React.CSSProperties; src?: string }> = ({ w, x, y, style, src = WM }) => <Img src={staticFile(src)} style={{ position: "absolute", left: x - w / 2, top: y, width: w, ...style }} />;
const Tag: React.FC<{ y: number; c?: string }> = ({ y, c = C.g3 }) => <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", fontFamily: FONT, fontSize: 40, color: c, letterSpacing: -0.3 }}>Everything in its place. Everything in flow.</div>;

const A: React.FC = () => (     // A. The line of light: the flow line arrives as light, crosses a dark glass floor and resolves under the name
  <AbsoluteFill style={{ backgroundColor: "#07090d" }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 60% 45% at 50% 46%, rgba(201,204,209,0.16) 0%, rgba(201,204,209,0) 70%)" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 640, bottom: 0, background: "linear-gradient(180deg, rgba(201,204,209,0.07) 0%, rgba(201,204,209,0) 60%)" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 639, height: 1.5, background: "linear-gradient(90deg, rgba(201,204,209,0) 0%, rgba(201,204,209,0.5) 50%, rgba(201,204,209,0) 100%)" }} />
    <svg width={1920} height={1080} style={{ position: "absolute" }}>
      <defs><filter id="gl" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="14" /></filter><filter id="gl2" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="46" /></filter>
        <linearGradient id="lg" x1="0" x2="1"><stop offset="0" stopColor="#F0B65A" stopOpacity="0" /><stop offset="0.35" stopColor="#F0B65A" /><stop offset="0.65" stopColor="#fff3dc" /><stop offset="1" stopColor="#F0B65A" stopOpacity="0" /></linearGradient></defs>
      {["gl2", "gl", ""].map((f, i) => <path key={i} d="M -40 470 C 300 520, 420 596, 560 596 L 1360 596 C 1500 596, 1620 520, 1960 470" fill="none" stroke="url(#lg)" strokeWidth={i === 2 ? 3 : 10} filter={f ? `url(#${f})` : undefined} opacity={i === 2 ? 1 : 0.8} />)}
    </svg>
    <Mark w={900} x={960} y={420} style={{ filter: "drop-shadow(0 0 34px rgba(240,182,90,0.28))" }} />
    <Mark w={900} x={960} y={655} style={{ transform: "scaleY(-1)", opacity: 0.16, filter: "blur(3px)", WebkitMaskImage: "linear-gradient(0deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 85%)" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 420, height: 160, background: "linear-gradient(105deg, rgba(255,255,255,0) 42%, rgba(255,255,255,0.55) 50%, rgba(255,255,255,0) 58%)", mixBlendMode: "overlay" }} />
    <Tag y={760} />
    <Grain />
  </AbsoluteFill>
);
const PL = ["home", "x-exec", "w8-crm-pipeline", "x-variance", "L10-journal-pr", "x-people", "w8-rep-builder", "x-audit", "x-settlement", "w8-intel-fraud", "x-quote", "x-payments"];
const B: React.FC = () => (     // B. Built from the product: real screens fall back in depth and the name stands where they met
  <AbsoluteFill style={{ backgroundColor: C.ink, overflow: "hidden" }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 48%, rgba(201,204,209,0.2) 0%, rgba(201,204,209,0) 70%)" }} />
    <div style={{ position: "absolute", inset: 0, perspective: 1300 }}>
      {PL.map((s, i) => { const a = (i / PL.length) * Math.PI * 2, r = 760 + (i % 3) * 120, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.5, z = -700 - (i % 4) * 260;
        return <div key={s} style={{ position: "absolute", left: 960 - 260, top: 540 - 165, width: 520, height: 330, borderRadius: 14, backgroundColor: "#fff", ...cropStyle(s, [216, 96, 1224, 765], 520), transform: `translate3d(${x}px, ${y}px, ${z}px) rotateY(${-Math.cos(a) * 34}deg) rotateX(${Math.sin(a) * 16}deg)`, opacity: 0.5 - (i % 4) * 0.07, filter: `blur(${2 + (i % 4) * 1.6}px)`, boxShadow: "0 30px 90px rgba(0,0,0,0.6)" }} />; })}
    </div>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 46% 30% at 50% 48%, rgba(16,21,28,0.9) 0%, rgba(16,21,28,0) 100%)" }} />
    <Mark w={940} x={960} y={428} style={{ filter: "drop-shadow(0 18px 50px rgba(0,0,0,0.7))" }} />
    <div style={{ position: "absolute", left: 960 - 120, top: 606, width: 240, height: 4, borderRadius: 2, background: C.warm, boxShadow: "0 0 30px rgba(240,182,90,0.7)" }} />
    <Tag y={660} c={C.paper} />
    <Grain />
  </AbsoluteFill>
);
const Cc: React.FC = () => (    // C. Ink on paper: the frame turns to paper and the name is struck in ink, under a hard raking light
  <AbsoluteFill style={{ backgroundColor: "#eef0f2", overflow: "hidden" }}>
    <AbsoluteFill style={{ background: "linear-gradient(118deg, #ffffff 0%, #f1f3f5 46%, #d9dde2 100%)" }} />
    <div style={{ position: "absolute", left: -200, top: -300, width: 1500, height: 2000, background: "linear-gradient(90deg, rgba(16,21,28,0) 0%, rgba(16,21,28,0.07) 100%)", transform: "rotate(18deg)" }} />
    <div style={{ position: "absolute", left: 250, top: 250, width: 1420, height: 560, background: "#fbfcfd", boxShadow: "40px 60px 120px rgba(16,21,28,0.28), 0 0 0 1px rgba(16,21,28,0.05)", transform: "perspective(1800px) rotateX(9deg) rotateY(-6deg)" }}>
      <Img src={staticFile("brand/mubinflow-wordmark-ink.svg")} style={{ position: "absolute", left: 250, top: 180, width: 920, filter: "drop-shadow(3px 5px 0 rgba(16,21,28,0.12))" }} />
      <div style={{ position: "absolute", left: 250, top: 360, width: 240, height: 6, background: C.warm }} />
      <div style={{ position: "absolute", left: 250, top: 400, fontFamily: FONT, fontSize: 38, color: "#3a424e" }}>Everything in its place. Everything in flow.</div>
    </div>
    <Grain o={0.04} />
  </AbsoluteFill>
);
export const LogoDir: React.FC<{ dir: "A" | "B" | "C" }> = ({ dir }) => (dir === "A" ? <A /> : dir === "B" ? <B /> : <Cc />);
