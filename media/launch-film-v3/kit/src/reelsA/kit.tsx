import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, FONT, NUMS, Grain } from "../main/parts";
import { CapCtx, useCap } from "../fast/Fast";
import { Sting } from "../logo/Sting";

/* Reels 1 to 3 (9:16, 1080x1920, 30 frames a second). Every element is a function of the frame and never rests.
 * Rules built in: one caption at a time (a shot's words wait for the transition in and leave before the transition
 * out); a screen plane arrives in place, inside a 5 % margin, after the transition has carried the background in;
 * no clip-path, filter or blend mode on anything that wraps a 3D layer; figures are shown only at their own value. */
export const RW = 1080, RH = 1920, R30 = 30, N = 18;
export type Region = [number, number, number, number];
const E = { out: Easing.out(Easing.cubic), io: Easing.inOut(Easing.cubic), snap: Easing.bezier(0.16, 1, 0.3, 1), in: Easing.in(Easing.cubic) };
export const p = (t: number, t0: number, d: number, e: keyof typeof E = "snap") => E[e](interpolate(t, [t0, t0 + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const TAG = "Sample data · Zarqan Demo Bank";
/** A screen region, cut to its own file by reelsA/capture/crops.py (a whole capture drawn as a background is painted in pieces). */
const crop = (src: string, r: Region) => staticFile(`reelsA/crops/${src}-${r.join("-")}.png`);
const SAFE_TOP = 250;                    // the app's own interface covers the top and the bottom of a reel

/* ---------------------------------------------------------------- transitions: 18 frames, eased, ten kinds */
export type Fx = "none" | "fade" | "focus" | "left" | "right" | "up" | "down" | "scale" | "push" | "sweep" | "iris";
export const FX: React.FC<{ type: Fx; children: React.ReactNode }> = ({ type, children }) => {
  const f = useCurrentFrame();
  const k = E.io(interpolate(f, [0, N], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  let st: React.CSSProperties = {};
  if (k < 1) {
    if (type === "fade") st = { opacity: k };
    if (type === "focus") st = { opacity: k, transform: `scale(${1.05 - 0.05 * k})` };
    if (type === "left") st = { transform: `translateX(${(1 - k) * 100}%)`, boxShadow: "-60px 0 120px rgba(0,0,0,0.6)" };
    if (type === "right") st = { transform: `translateX(${-(1 - k) * 100}%)`, boxShadow: "60px 0 120px rgba(0,0,0,0.6)" };
    if (type === "up") st = { transform: `translateY(${(1 - k) * 100}%)`, boxShadow: "0 -60px 120px rgba(0,0,0,0.6)" };
    if (type === "down") st = { transform: `translateY(${-(1 - k) * 100}%)`, boxShadow: "0 60px 120px rgba(0,0,0,0.6)" };
    if (type === "scale") st = { opacity: Math.min(1, k * 1.6), transform: `scale(${1.26 - 0.26 * k})` };
    if (type === "push") st = { opacity: Math.min(1, k * 1.4), transform: `scale(${0.82 + 0.18 * k})` };
    if (type === "sweep") { const y = k * 130; st = { clipPath: `polygon(0 0, 100% 0, 100% ${y - 18}%, 0 ${y}%)` }; }      // flat shots only
    if (type === "iris") st = { clipPath: `circle(${k * 125}% at 50% 42%)` };                                              // flat shots only
  }
  return <AbsoluteFill style={st}>{children}</AbsoluteFill>;
};

/* ---------------------------------------------------------------- footage, full height, always moving */
export const Foot: React.FC<{ file: string; from?: number; len: number; fx?: number; z0?: number; z1?: number; dark?: number; children?: React.ReactNode }> =
  ({ file, from = 0, len, fx = 0.5, z0 = 1.03, z1 = 1.14, dark = 0.3, children }) => {
    const f = useCurrentFrame(), k = f / len;
    return (
      <AbsoluteFill style={{ backgroundColor: C.deep, overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `scale(${lerp(z0, z1, k)})`, transformOrigin: "50% 45%" }}>
          <OffthreadVideo src={staticFile(`f30i/${file}.mp4`)} startFrom={from} muted style={{ width: RW, height: RH, objectFit: "cover", objectPosition: `${fx * 100}% 50%`, filter: "contrast(1.08) saturate(0.88) brightness(0.9)" }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(11,15,20,${dark}) 0%, rgba(11,15,20,${dark * 0.35}) 38%, rgba(11,15,20,${dark + 0.42}) 100%)` }} />
        {children}
        <Grain />
      </AbsoluteFill>
    );
  };
/** Large words over footage: a label of a few words, never the voice line word for word. */
export const Say: React.FC<{ lines: string[]; kicker?: string; y?: number; size?: number; hot?: number }> = ({ lines, kicker, y = 1090, size = 132, hot }) => {
  const f = useCurrentFrame(), t = f / R30, cap = useCap(), c = React.useContext(CapCtx), a = c.enter / R30;
  return (
    <div style={{ position: "absolute", left: 80, width: RW - 160, top: y, fontFamily: FONT, color: C.paper, opacity: cap }}>
      {kicker ? <div style={{ fontSize: 30, letterSpacing: 6, textTransform: "uppercase", color: C.warm, fontWeight: 500, marginBottom: 20, opacity: p(t, a, 0.3) }}>{kicker}</div> : null}
      {lines.map((ln, i) => { const q = p(t, a + 0.04 + i * 0.1, 0.34); return <div key={i} style={{ fontSize: size, fontWeight: 600, letterSpacing: -size * 0.032, lineHeight: 1.03, color: hot === i ? C.warm : C.paper, opacity: q, transform: `translateY(${(1 - q) * 40}px) scale(${1 + t * 0.006})`, transformOrigin: "0 60%", textShadow: "0 8px 60px rgba(0,0,0,0.6)" }}>{ln}</div>; })}
    </div>
  );
};

/* ---------------------------------------------------------------- a real screen as a plane in the room */
export type PS = { src: string; region: Region; kicker?: string; head: string[]; bg?: string; bgFrom?: number; fx?: number; side?: 1 | -1; later?: { src: string; at: number; region?: Region }; mark?: Region; markAt?: number; len: number };
export const Plane: React.FC<PS> = ({ src, region, kicker, head, bg, bgFrom = 0, fx = 0.5, side = 1, later, mark, markAt = 0.95, len }) => {
  const f = useCurrentFrame(), t = f / R30, k = f / len, cap = useCap();
  const swap = !!later && t >= later.at, r = swap && later!.region ? later!.region : region, s2 = swap ? later!.src : src;
  const maxW = 900, maxH = 880;
  const w = Math.min(maxW, (maxH * r[2]) / r[3]), h = (w * r[3]) / r[2];
  const cx = RW / 2, cy = 1150;
  const ent = p(t, 0.34, 0.6, "io"), vis = p(t, 0.34, 0.26, "out");            // the plane arrives in place once the transition has carried the background in
  const ry = -side * (lerp(12, 5.5, ent) - k * 5), rx = lerp(7, 2.5, ent) - k * 2;
  const sp = swap ? p(t, later!.at, 0.45, "io") : 1;
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: "hidden" }}>
      {bg ? (<>
        <AbsoluteFill style={{ transform: `scale(${1.08 + k * 0.07})`, transformOrigin: "50% 40%" }}>
          <OffthreadVideo src={staticFile(`f30i/${bg}.mp4`)} startFrom={bgFrom} muted style={{ width: RW, height: RH, objectFit: "cover", objectPosition: `${fx * 100}% 50%`, filter: "contrast(1.06) saturate(0.86) brightness(0.84)" }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(11,15,20,0.66) 0%, rgba(11,15,20,0.3) 45%, rgba(11,15,20,0.6) 100%)" }} />
      </>) : (
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 55% at 50% 58%, rgba(201,204,209,0.15) 0%, rgba(201,204,209,0) 72%)", transform: `scale(${1 + k * 0.08})` }} />
      )}
      <div style={{ position: "absolute", inset: 0, perspective: 2400, perspectiveOrigin: "50% 58%" }}>
        <div style={{ position: "absolute", left: cx - w / 2, top: cy - h / 2, width: w, height: h, transform: `translateX(${-side * (k - 0.5) * 44}px) translateZ(${lerp(-260, -30, ent) + k * 50}px) translateY(${-k * 16}px) rotateY(${ry}deg) rotateX(${rx}deg)`, opacity: vis }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 34, overflow: "hidden", backgroundColor: "#fff", boxShadow: "0 70px 180px rgba(0,0,0,0.65), 0 0 0 1.5px rgba(255,255,255,0.16)" }}>
            <Img src={crop(s2, r)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, backgroundColor: "#fff", transform: swap ? `translateY(${(1 - sp) * 100}%)` : undefined, boxShadow: swap ? "0 -30px 60px rgba(0,0,0,0.25)" : undefined, zIndex: 1 }} />
            {swap ? <Img src={crop(src, region)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h }} /> : null}
            {mark && !swap ? <div style={{ position: "absolute", left: ((mark[0] - r[0]) * w) / r[2], top: ((mark[1] - r[1]) * w) / r[2], width: ((mark[2] * w) / r[2]) * p(t, markAt, 0.5, "io"), height: (mark[3] * w) / r[2], background: "rgba(240,182,90,0.26)", borderBottom: `4px solid ${C.warm}`, zIndex: 2 }} /> : null}
            <div style={{ position: "absolute", left: 0, right: 0, top: `${k * 130 - 15}%`, height: 110, background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.5) 50%, rgba(255,255,255,0) 100%)", opacity: 0.3, zIndex: 3 }} />
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 70, width: RW - 140, top: SAFE_TOP, height: cy - h / 2 - SAFE_TOP - 30, display: "flex", flexDirection: "column", justifyContent: "center", textAlign: "center", fontFamily: FONT, color: C.paper, opacity: cap }}>
        {kicker ? <div style={{ fontSize: 30, letterSpacing: 5, textTransform: "uppercase", color: C.warm, fontWeight: 500, marginBottom: 20, opacity: p(t, 0.6, 0.3) }}>{kicker}</div> : null}
        {head.map((ln, i) => { const q = p(t, 0.62 + i * 0.09, 0.32); return <div key={i} style={{ fontSize: 98, fontWeight: 600, lineHeight: 1.04, letterSpacing: -3.2, opacity: q, transform: `translateY(${(1 - q) * 34}px) scale(${1 + t * 0.005})`, textShadow: "0 8px 50px rgba(0,0,0,0.6)" }}>{ln}</div>; })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1624, textAlign: "center", fontFamily: FONT, fontSize: 28, color: C.g5, opacity: cap }}>{TAG}</div>
      <Grain />
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- the figure, only ever at its own value */
export const Figure: React.FC<{ value: string; kicker: string; sub?: string; unit?: string }> = ({ value, kicker, sub, unit = "AED" }) => {
  const f = useCurrentFrame(), t = f / R30, cap = useCap(), [a, b] = value.split(".");
  const lock = p(t, 1.1, 0.3), groups = a.split(",");
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 95% 45% at 50% 46%, rgba(201,204,209,0.14) 0%, rgba(201,204,209,0) 70%)", transform: `scale(${1 + t * 0.04})` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center", fontFamily: FONT, fontSize: 34, letterSpacing: 7, color: C.warm, fontWeight: 500, opacity: p(t, 0.5, 0.3) * cap }}>{kicker}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 720, textAlign: "center", fontFamily: FONT, fontFeatureSettings: NUMS, color: C.paper, whiteSpace: "nowrap", transform: `scale(${lerp(0.94, 1, p(t, 0.3, 0.4)) + lock * 0.02 + t * 0.02})` }}>
        <div style={{ fontSize: 54, fontWeight: 500, color: C.g5, letterSpacing: 4, marginBottom: 6, opacity: p(t, 0.5, 0.3) }}>{unit}</div>
        {groups.map((g, i) => { const q = p(t, 0.55 + i * 0.12, 0.32, "out"); return <span key={i} style={{ display: "inline-block", fontSize: 214, fontWeight: 500, letterSpacing: -8, opacity: q, transform: `translateY(${(1 - q) * 56}px)` }}>{i ? "," : ""}{g}</span>; })}
        {b ? <span style={{ display: "inline-block", fontSize: 96, fontWeight: 500, color: C.g3, opacity: p(t, 0.55 + groups.length * 0.12, 0.32, "out"), transform: `translateY(${(1 - p(t, 0.55 + groups.length * 0.12, 0.32, "out")) * 56}px)` }}>.{b}</span> : null}
      </div>
      <div style={{ position: "absolute", left: RW / 2 - 430 * lock, width: 860 * lock, top: 1090, height: 6, borderRadius: 3, background: C.warm }} />
      {sub ? <div style={{ position: "absolute", left: 60, right: 60, top: 1140, textAlign: "center", fontFamily: FONT, fontSize: 60, fontWeight: 500, color: C.g3, opacity: p(t, 1.2, 0.3) * cap }}>{sub}</div> : null}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1624, textAlign: "center", fontFamily: FONT, fontSize: 28, color: C.g5, opacity: cap }}>{TAG}</div>
      <Grain />
    </AbsoluteFill>
  );
};

/** The name, mid-film: the approved logo animation's short form. */
export const Mark: React.FC = () => <Sting bug cta={false} audio={false} />;
/** The approved sting, exactly as delivered (the derived tall file), untouched by any transition. */
export const EndSting: React.FC = () => <AbsoluteFill style={{ backgroundColor: "#07090d" }}><OffthreadVideo src={staticFile("reelsA/MubinFlow_StingEnTall.mp4")} muted style={{ width: RW, height: RH }} /></AbsoluteFill>;
/* ---------------------------------------------------------------- a reel: shots that start on a spoken word */
export type Shot = { at: number; fx: Fx; el: (len: number) => React.ReactNode };
export const Reel: React.FC<{ shots: Shot[]; stingAt: number; total: number; mix?: string; audio?: boolean }> = ({ shots, stingAt, total, mix, audio = true }) => {
  const f = useCurrentFrame();
  const dip = E.io(interpolate(f, [stingAt - N, stingAt], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));       // the last shot dips to the sting's own ground
  return (
    <AbsoluteFill style={{ backgroundColor: C.deep }}>
            {shots.map((s, i) => {
        const last = i + 1 === shots.length, b = last ? stingAt : shots[i + 1].at + N;
        return <Sequence key={i} from={s.at} durationInFrames={b - s.at}><CapCtx.Provider value={{ enter: i ? N : 4, exit: last ? b - s.at - N : b - s.at - N }}><FX type={i ? s.fx : "none"}>{s.el(b - s.at)}</FX></CapCtx.Provider></Sequence>;
      })}
      {f < stingAt && dip > 0 ? <AbsoluteFill style={{ backgroundColor: "#07090d", opacity: dip }} /> : null}
      <Sequence from={stingAt} durationInFrames={total - stingAt}><EndSting /></Sequence>
      {audio && mix ? <Audio src={staticFile(mix)} /> : null}
    </AbsoluteFill>
  );
};

/** Voice cues for a reel: the time of a word, the frame a shot starts (0.45 s before its word, so the transition has
 * finished when the word is spoken), and the frame the sting starts (just before the closing line). */
export const cues = (vo: any) => {
  const L = vo.lines as { id: string; start: number; words: { w: string; s: number }[] }[];
  const W = (line: string, w?: string, nth = 0) => { const l = L.find((x) => x.id === line)!; const k = w ? l.words.filter((x) => x.w.toLowerCase().replace(/[^a-z]/g, "").startsWith(w))[nth] : undefined; return (k ?? l.words[0]).s; };
  const at = (line: string, w?: string, lead = 0.45, nth = 0) => Math.round((W(line, w, nth) - lead) * R30);
  return { W, at, sting: Math.round((W("end") - 0.34) * R30) };
};
