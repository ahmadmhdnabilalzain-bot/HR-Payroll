import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, FONT, NUMS, Grain } from "../main/parts";
export const cropFile = (src: string, r: Region) => staticFile(`rb/c/${src}_${r[0]}_${r[1]}_${r[2]}_${r[3]}.png`);

/* Reels 4 to 6 (9:16, 1080x1920, true 30 frames a second).
 * Every shot is a pure function of its local frame and never rests. A shot's clock starts when the transition into it
 * starts; its words appear only once that transition has finished and are gone before the next one begins, so there is
 * one caption on screen at a time. Transitions are 18 frames, eased, and use transforms and opacity only: no clip-path,
 * no filter and no blend mode on anything that wraps a 3D layer (the headless renderer tiles those). */
export const FPS = 30, W = 1080, H = 1920, TR = 18;
export type Region = readonly [number, number, number, number];
const E = { out: Easing.out(Easing.cubic), io: Easing.inOut(Easing.cubic), snap: Easing.bezier(0.16, 1, 0.3, 1), in: Easing.in(Easing.cubic), soft: Easing.bezier(0.2, 0.7, 0.2, 1) };
export const p = (t: number, t0: number, d: number, e: keyof typeof E = "snap") => E[e](interpolate(t, [t0, t0 + Math.max(1e-4, d)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const cl = (x: number) => Math.max(0, Math.min(1, x));
const useT = () => useCurrentFrame() / FPS;

/** Caption window of the current shot, in its local frames. */
export const CapCtx = React.createContext<{ enter: number; exit: number }>({ enter: 0, exit: 1e9 });
export const useCap = () => { const c = React.useContext(CapCtx), f = useCurrentFrame(); return cl((f - c.enter) / 7) * (1 - cl((f - (c.exit - 7)) / 7)); };
export const VoCtx = React.createContext<any>({ lines: [] });
/** Seconds from the film's start at which the current shot's clock starts. */
export const T0Ctx = React.createContext<number>(0);
const SAFE = 60;                                            // 5 % of the width, rounded up
export const SAMPLE = "Sample data · fictional company";

/* ------------------------------------------------------------------ transitions */
export type Tr = "fade" | "pushUp" | "pushLeft" | "pushDown" | "pushRight" | "cover" | "uncover" | "zoom" | "dip" | "wipeRight" | "wipeDown" | "swing" | "cut";
type Lay = { a: React.CSSProperties; b: React.CSSProperties; bWrap?: { w?: number; h?: number }; veil?: number; bOnTop?: boolean };
const lay = (tr: Tr, k: number): Lay => {
  switch (tr) {
    case "pushUp": return { a: { transform: `translateY(${-k * H}px)` }, b: { transform: `translateY(${(1 - k) * H}px)` } };
    case "pushDown": return { a: { transform: `translateY(${k * H}px)` }, b: { transform: `translateY(${-(1 - k) * H}px)` } };
    case "pushLeft": return { a: { transform: `translateX(${-k * W}px)` }, b: { transform: `translateX(${(1 - k) * W}px)` } };
    case "pushRight": return { a: { transform: `translateX(${k * W}px)` }, b: { transform: `translateX(${-(1 - k) * W}px)` } };
    case "cover": return { a: { transform: `scale(${1 - 0.07 * k})` }, b: { transform: `translateY(${(1 - k) * H}px)` }, veil: 0.55 * k };
    case "uncover": return { a: { transform: `translateY(${-k * H}px)` }, b: { transform: `scale(${1.09 - 0.09 * k})` }, bOnTop: false };
    case "zoom": return { a: { transform: `scale(${1 + 0.42 * k})`, opacity: 1 - cl(k * 1.25) }, b: { transform: `scale(${0.84 + 0.16 * k})`, opacity: cl(k * 1.6) }, bOnTop: false };
    case "dip": return { a: { opacity: 1 - cl(k * 2) }, b: { opacity: cl(k * 2 - 1) } };
    case "wipeRight": return { a: { transform: `translateX(${k * 60}px)` }, b: {}, bWrap: { w: k * W } };
    case "wipeDown": return { a: { transform: `translateY(${k * 80}px)` }, b: {}, bWrap: { h: k * H } };
    case "swing": return { a: { transform: `translateX(${-k * W * 1.12}px) rotate(${-5 * k}deg)`, transformOrigin: "50% 100%" }, b: { transform: `translateX(${(1 - k) * W * 1.12}px) rotate(${5 * (1 - k)}deg)`, transformOrigin: "50% 100%" } };
    case "cut": return { a: { opacity: k < 0.5 ? 1 : 0 }, b: { opacity: k < 0.5 ? 0 : 1 } };
    default: return { a: {}, b: { opacity: k } };
  }
};

export type ShotDef = { cut: number; tr: Tr; el: (len: number) => React.ReactNode; name?: string };
/** Lays the shots out: shot i is on screen from cut_i - 9 to cut_(i+1) + 9; the two overlap for the 18-frame transition. */
export const Timeline: React.FC<{ shots: ShotDef[]; total: number; vo: any }> = ({ shots, total, vo }) => {
  const f = useCurrentFrame(), h = TR / 2;
  return (
    <VoCtx.Provider value={vo}>
      <AbsoluteFill style={{ backgroundColor: C.deep, overflow: "hidden" }}>
        {shots.map((s, i) => {
          const start = i === 0 ? 0 : s.cut - h, end = i + 1 < shots.length ? shots[i + 1].cut + h : total, len = end - start;
          if (f < start || f >= end) return null;
          const nextTr = i + 1 < shots.length ? shots[i + 1].tr : "fade";
          const kin = i === 0 ? 1 : E.io(cl((f - start + 1) / TR)), kout = i + 1 < shots.length ? E.io(cl((f - (end - TR) + 1) / TR)) : 0;
          const incoming = i > 0 && f < start + TR, outgoing = i + 1 < shots.length && f >= end - TR;
          const L = incoming ? lay(s.tr, kin) : null, Lo = outgoing ? lay(nextTr, kout) : null;
          const st: React.CSSProperties = incoming ? L!.b : outgoing ? Lo!.a : {};
          const z = incoming ? (L!.bOnTop === false ? 1 : 3) : outgoing ? (Lo!.bOnTop === false ? 3 : 1) : 2;
          const wrap = incoming && L!.bWrap ? L!.bWrap : null;
          const inner = (
            <CapCtx.Provider value={{ enter: i === 0 ? 2 : TR, exit: i + 1 < shots.length ? len - TR : len + 99 }}>
              <T0Ctx.Provider value={start / FPS}>{s.el(len)}</T0Ctx.Provider>
            </CapCtx.Provider>
          );
          return (
            <Sequence key={i} from={start} durationInFrames={len} layout="none">
              <AbsoluteFill style={{ zIndex: z, ...(wrap ? { width: wrap.w ?? W, height: wrap.h ?? H, overflow: "hidden" } : st) }}>
                <AbsoluteFill style={{ width: W, height: H, backgroundColor: C.deep, overflow: "hidden" }}>{inner}</AbsoluteFill>
                {outgoing && Lo!.veil ? <AbsoluteFill style={{ backgroundColor: C.deep, opacity: Lo!.veil }} /> : null}
              </AbsoluteFill>
              {wrap ? <div style={{ position: "absolute", zIndex: 4, left: wrap.w !== undefined ? wrap.w - 3 : 0, top: wrap.h !== undefined ? wrap.h - 3 : 0, width: wrap.w !== undefined ? 3 : W, height: wrap.h !== undefined ? 3 : H, background: C.warm, opacity: 0.9 * (1 - cl((kin - 0.9) * 10)) }} /> : null}
            </Sequence>
          );
        })}
      </AbsoluteFill>
    </VoCtx.Provider>
  );
};

/** Every capture used is loaded before the first frame that shows it. */
export const Preload: React.FC<{ caps: string[] }> = ({ caps }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 4, height: 4, overflow: "hidden", opacity: 0.01 }}>
    {caps.map((c) => <Img key={c} src={c} style={{ width: 4, height: 4 }} />)}
  </div>
);

/* ------------------------------------------------------------------ footage, full height, cropped on its subject */
export const Foot: React.FC<{ file: string; from?: number; len: number; fx?: number; z0?: number; z1?: number; dark?: number; drift?: number; children?: React.ReactNode }> =
  ({ file, from = 0, len, fx = 0.5, z0 = 1.03, z1 = 1.13, dark = 0.3, drift = 0, children }) => {
    const f = useCurrentFrame(), k = f / Math.max(1, len);
    return (
      <AbsoluteFill style={{ backgroundColor: C.deep, overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `translateX(${drift * (k - 0.5) * 60}px) scale(${lerp(z0, z1, k)})`, transformOrigin: `${fx * 100}% 46%` }}>
          <OffthreadVideo src={staticFile(`f30i/${file}.mp4`)} startFrom={from} muted style={{ width: W, height: H, objectFit: "cover", objectPosition: `${fx * 100}% 50%`, filter: "contrast(1.07) saturate(0.86) brightness(0.9)" }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(11,15,20,${dark + 0.18}) 0%, rgba(11,15,20,${dark * 0.5}) 30%, rgba(11,15,20,${dark * 0.6}) 58%, rgba(11,15,20,${dark + 0.42}) 100%)` }} />
        {children}
        <Grain o={0.07} />
      </AbsoluteFill>
    );
  };

/* ------------------------------------------------------------------ type */
/** The spoken line, word by word, each word arriving as it is said. */
export const Words: React.FC<{ line: string; size?: number; y: number; hot?: string; from?: number; to?: number; align?: "left" | "center" }> = ({ line, size = 104, y, hot, from = 0, to = 99, align = "left" }) => {
  const t = useT() + React.useContext(T0Ctx), cap = useCap();
  const l = React.useContext(VoCtx).lines.find((q: any) => q.id === line);
  if (!l) return null;
  return (
    <div style={{ opacity: cap, position: "absolute", left: 84, width: W - 168, top: y, textAlign: align, fontFamily: FONT, fontSize: size, fontWeight: 600, letterSpacing: -size * 0.03, lineHeight: 1.06, color: C.paper, textShadow: "0 6px 44px rgba(0,0,0,0.7)" }}>
      {l.words.slice(from, to).map((w: any, i: number) => {
        const k = p(t, w.s - 0.05, 0.2), isHot = hot && w.w.toLowerCase().replace(/[^a-z]/g, "").startsWith(hot);
        return <span key={i} style={{ display: "inline-block", marginRight: size * 0.24, opacity: k, transform: `translateY(${(1 - k) * 40}px) scale(${1 + Math.max(0, t - w.s) * 0.005})`, color: isHot ? C.warm : C.paper }}>{w.w}</span>;
      })}
    </div>
  );
};
/** A headline: an optional kicker and up to three short lines. */
export const Head: React.FC<{ kicker?: string; lines: string[]; y: number; size?: number; at?: number; align?: "left" | "center" }> = ({ kicker, lines, y, size = 92, at = 0.62, align = "left" }) => {
  const t = useT(), cap = useCap();
  return (
    <div style={{ position: "absolute", left: 84, width: W - 168, top: y, textAlign: align, fontFamily: FONT, color: C.paper, opacity: cap }}>
      {kicker ? <div style={{ fontSize: 30, letterSpacing: 5, textTransform: "uppercase", color: C.warm, fontWeight: 600, marginBottom: 20, opacity: p(t, at, 0.3), textShadow: "0 3px 24px rgba(0,0,0,0.7)" }}>{kicker}</div> : null}
      {lines.map((ln, i) => { const q = p(t, at + 0.05 + i * 0.09, 0.34); return <div key={i} style={{ fontSize: size, fontWeight: 600, lineHeight: 1.05, letterSpacing: -size * 0.032, opacity: q, transform: `translateY(${(1 - q) * 34}px) scale(${1 + t * 0.004})`, transformOrigin: align === "center" ? "50% 50%" : "0 50%", textShadow: "0 6px 44px rgba(0,0,0,0.7)" }}>{ln}</div>; })}
    </div>
  );
};
export const Tag: React.FC = () => <div style={{ position: "absolute", left: 0, right: 0, top: 1530, textAlign: "center", fontFamily: FONT, fontSize: 27, color: C.g5, letterSpacing: 0.2, opacity: useCap() }}>{SAMPLE}</div>;

/** Ink ground with a slow light: nothing on it is ever still. */
export const Ink: React.FC<{ children?: React.ReactNode; lx?: number; ly?: number }> = ({ children, lx = 50, ly = 40 }) => {
  const t = useT();
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 95% 55% at ${lx + Math.sin(t * 0.5) * 4}% ${ly}%, rgba(201,204,209,0.15) 0%, rgba(201,204,209,0) 72%)`, transform: `scale(${1 + t * 0.03})` }} />
      {children}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 80% at 50% 50%, rgba(0,0,0,0) 55%, rgba(4,6,9,0.5) 100%)" }} />
      <Grain />
    </AbsoluteFill>
  );
};

/** A question or statement on ink, said as it is read. */
export const Ask: React.FC<{ line: string; hot?: string; size?: number; y?: number; kicker?: string; from?: number; to?: number }> = ({ line, hot, size = 128, y = 640, kicker, from, to }) => {
  const t = useT();
  return (
    <Ink>
      {kicker ? <div style={{ position: "absolute", left: 84, top: y - 78, fontFamily: FONT, fontSize: 30, letterSpacing: 5, textTransform: "uppercase", color: C.warm, fontWeight: 600, opacity: p(t, 0.5, 0.3) * useCap() }}>{kicker}</div> : null}
      <Words line={line} y={y} size={size} hot={hot} from={from} to={to} />
      <div style={{ position: "absolute", left: 84, top: y - 110 - (kicker ? 60 : 0), width: 150 * p(t, 0.45, 0.6, "io") + t * 6, height: 6, borderRadius: 3, background: C.warm, opacity: useCap() }} />
    </Ink>
  );
};

/* ------------------------------------------------------------------ the real screen, as a plane in the room */
export type PlaneP = {
  src: string; region: Region; kicker?: string; head: string[]; bg?: string; bgFrom?: number; bgFx?: number; side?: 1 | -1; top?: boolean;
  mark?: Region; later?: { src: string; at: number; region?: Region }; len: number; headSize?: number; pw?: number;
};
/** One real capture, cropped to the control the line is about, standing in depth: on ink, or in the room over footage.
 * The plane is at most 900 px wide and turns no more than 9 degrees, so it stays inside the 5 % margin all shot. */
export const Plane: React.FC<PlaneP> = ({ src, region, kicker, head, bg, bgFrom = 0, bgFx = 0.5, side = 1, top = false, mark, later, len, headSize = 88, pw = 930 }) => {
  const f = useCurrentFrame(), t = f / FPS, k = f / Math.max(1, len), cap = useCap();
  const swap = !!later && t >= later.at, r = swap && later!.region ? later!.region : region, s2 = swap ? later!.src : src;
  const maxH = 1010, w = Math.min(pw, (maxH * r[2]) / r[3]), h = (w * r[3]) / r[2];
  const headH = (kicker ? 62 : 0) + head.length * headSize * 1.05;
  const cy = top ? 330 + h / 2 : 1470 - h / 2, hy = top ? 330 + h + 70 : Math.max(250, 1470 - h - 70 - headH);
  const ent = p(t, 0.12, 0.7, "io"), sp = swap ? p(t, later!.at, 0.45, "io") : 1;
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: "hidden" }}>
      {bg ? (<>
        <AbsoluteFill style={{ transform: `scale(${1.12 + k * 0.07})`, transformOrigin: `${bgFx * 100}% 40%` }}>
          <OffthreadVideo src={staticFile(`f30i/${bg}.mp4`)} startFrom={bgFrom} muted style={{ width: W, height: H, objectFit: "cover", objectPosition: `${bgFx * 100}% 50%`, filter: "contrast(1.05) saturate(0.82) brightness(0.8)" }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(11,15,20,0.6) 0%, rgba(11,15,20,0.3) 45%, rgba(11,15,20,0.62) 100%)" }} />
      </>) : (
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 95% 50% at ${50 + side * 8}% ${(cy / H) * 100}%, rgba(201,204,209,0.16) 0%, rgba(201,204,209,0) 72%)`, transform: `scale(${1 + k * 0.08})` }} />
      )}
      {/* The card is flat on purpose: scale and drift only. A perspective layer here was dropped in part by the headless
          renderer on about one frame in eight. Depth comes from the entrance, the shadow and the slow push. */}
      <div style={{ position: "absolute", left: W / 2 - w / 2, top: cy - h / 2, width: w, height: h, transform: `translate(${side * (1 - ent) * 26 - side * k * 8}px, ${(1 - ent) * 54 - k * 14}px) scale(${lerp(0.9, 1, ent) + k * 0.025})`, opacity: Math.min(1, ent * 2.4), borderRadius: 26, overflow: "hidden", backgroundColor: "#fff", boxShadow: "0 60px 150px rgba(0,0,0,0.62), 0 0 0 1.5px rgba(255,255,255,0.18)" }}>
        <Img src={cropFile(s2, r)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, backgroundColor: "#fff", transform: swap ? `translateY(${(1 - sp) * 100}%)` : undefined, zIndex: 1 }} />
        {swap ? <Img src={cropFile(src, region)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h }} /> : null}
        {mark ? <div style={{ position: "absolute", zIndex: 2, left: ((mark[0] - r[0]) * w) / r[2], top: ((mark[1] - r[1]) * w) / r[2], width: ((mark[2] * w) / r[2]) * p(t, 0.75, 0.55, "io"), height: (mark[3] * w) / r[2], background: "rgba(240,182,90,0.24)", borderBottom: `5px solid ${C.warm}` }} /> : null}
        <div style={{ position: "absolute", zIndex: 3, left: 0, right: 0, top: `${k * 135 - 18}%`, height: 110, background: "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.45) 50%, rgba(255,255,255,0) 100%)", opacity: 0.3 }} />
      </div>
      <Head kicker={kicker} lines={head} y={hy} size={headSize} />
      <Tag />
      <Grain />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ a figure, shown only at its own value */
export const Figure: React.FC<{ whole: string; cents: string; kicker: string; sub?: string; unit?: string }> = ({ whole, cents, kicker, sub, unit = "AED" }) => {
  const t = useT(), cap = useCap(), lock = p(t, 1.0, 0.3);
  const groups = whole.split(",");
  return (
    <Ink ly={44}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center", fontFamily: FONT, fontSize: 32, letterSpacing: 6, color: C.warm, fontWeight: 600, opacity: p(t, 0.55, 0.25) * cap }}>{kicker}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 716, textAlign: "center", fontFamily: FONT, fontFeatureSettings: NUMS, color: C.paper, whiteSpace: "nowrap", transform: `scale(${lerp(0.94, 1, p(t, 0.5, 0.35)) + lock * 0.02 + t * 0.008})`, opacity: cap }}>
        <span style={{ fontSize: 56, fontWeight: 500, color: C.g5, marginRight: 18 }}>{unit}</span>
        {groups.map((g, i) => { const q = p(t, 0.58 + i * 0.12, 0.3, "out"); return <span key={i} style={{ display: "inline-block", fontSize: 176, fontWeight: 500, letterSpacing: -6, opacity: q, transform: `translateY(${(1 - q) * 50}px)` }}>{i ? "," : ""}{g}</span>; })}
        <span style={{ display: "inline-block", fontSize: 84, fontWeight: 500, color: C.g3, opacity: p(t, 0.58 + groups.length * 0.12, 0.3, "out") }}>.{cents}</span>
      </div>
      <div style={{ position: "absolute", left: W / 2 - 440 * lock, width: 880 * lock, top: 960, height: 6, borderRadius: 3, background: C.warm, opacity: cap }} />
      {sub ? <div style={{ position: "absolute", left: 84, right: 84, top: 1010, textAlign: "center", fontFamily: FONT, fontSize: 58, fontWeight: 600, letterSpacing: -1.4, color: C.paper, opacity: p(t, 1.1, 0.3) * cap }}>{sub}</div> : null}
      <Tag />
    </Ink>
  );
};

/** Short labels lighting one after another on a line (stages, steps). */
export const Steps: React.FC<{ items: string[]; kicker?: string; at?: number; every?: number; head?: string[] }> = ({ items, kicker, at = 0.7, every = 0.42, head }) => {
  const t = useT(), cap = useCap(), x0 = 150, y0 = head ? 760 : 560, gap = 150;
  return (
    <Ink lx={40}>
      {head ? <Head kicker={kicker} lines={head} y={330} size={92} /> : kicker ? <div style={{ position: "absolute", left: 84, top: 430, fontFamily: FONT, fontSize: 30, letterSpacing: 5, textTransform: "uppercase", color: C.warm, fontWeight: 600, opacity: p(t, 0.55, 0.3) * cap }}>{kicker}</div> : null}
      <div style={{ position: "absolute", left: x0 + 9, top: y0 + 30, width: 4, height: (items.length - 1) * gap * p(t, at, every * items.length, "io") + t * 2, background: C.g7, opacity: cap }} />
      {items.map((s, i) => {
        const q = p(t, at + i * every, 0.3), on = p(t, at + i * every + 0.05, 0.25);
        return (
          <div key={s} style={{ position: "absolute", left: x0, top: y0 + i * gap, opacity: q * cap, transform: `translateX(${(1 - q) * 40}px)` }}>
            <div style={{ position: "absolute", left: 0, top: 20, width: 22, height: 22, borderRadius: 11, background: on > 0.5 ? C.warm : C.g7, transform: `scale(${1 + 0.25 * Math.sin(Math.min(1, on) * Math.PI)})` }} />
            <div style={{ position: "absolute", left: 64, top: -8, width: 800, fontFamily: FONT, fontSize: 76, fontWeight: 600, letterSpacing: -2.2, color: C.paper, whiteSpace: "nowrap" }}>{s}</div>
          </div>
        );
      })}
    </Ink>
  );
};

/** The group's name, before the approved sting. */
export const Group: React.FC<{ name: string; len: number }> = ({ name, len }) => {
  const f = useCurrentFrame(), t = useT(), cap = useCap() * (1 - cl((f - (len - 12)) / 10));
  const words = name.split(" ");
  return (
    <AbsoluteFill style={{ backgroundColor: "#07090d", overflow: "hidden" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 95% 30% at 50% 44%, rgba(201,204,209,${0.1 + 0.02 * Math.sin(t * 1.3)}) 0%, rgba(201,204,209,0) 70%)`, transform: `scale(${1 + t * 0.03})` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 690, textAlign: "center", fontFamily: FONT, fontSize: 30, letterSpacing: 6, color: C.warm, fontWeight: 600, opacity: p(t, 0.55, 0.3) * cap }}>MUBINFLOW</div>
      <div style={{ position: "absolute", left: 60, right: 60, top: 760, textAlign: "center", fontFamily: FONT, fontSize: 112, fontWeight: 600, letterSpacing: -3.6, lineHeight: 1.06, color: C.paper, opacity: cap }}>
        {words.map((w, i) => { const q = p(t, 0.6 + i * 0.1, 0.34); return <span key={i} style={{ display: "inline-block", marginRight: 26, opacity: q, transform: `translateY(${(1 - q) * 36}px) scale(${1 + t * 0.004})` }}>{w}</span>; })}
      </div>
      <Grain />
    </AbsoluteFill>
  );
};
/** The approved sting (the derived 9:16 file), played exactly as it is: nothing is drawn over it. */
export const StingClip: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#07090d" }}>
    <OffthreadVideo src={staticFile("rb/sting_tall.mp4")} muted style={{ width: W, height: H }} />
  </AbsoluteFill>
);
export const STING_FRAMES = 150;
