import React from "react";
import { AbsoluteFill, Img, Sequence, staticFile } from "remotion";
import {
  C, CameraPush, ClickRipple, CountUp, Cursor, DeviceFrame, DimCallout, FONT, FrameShift, MaskWipe, NUMS, PushSlide, ShareElementMorph, Stage, TypeLine,
  WhipPan, lerp, logLerp, prog, useKitFrame,
} from "../kit";
import { Ribbon, SampleTag } from "./parts";
import vo from "./vo.json";

export const FPS = 30;

/* ------------------------------------------------------------------ shot model */

/** Camera on a 1440x900 capture: centre (cx, cy) and visible width w, all in capture px. Height follows the window aspect. */
export type Cam = { cx: number; cy: number; w: number };
export type CursorKey = { t: number; x: number; y: number }; // seconds into the shot, capture px
export type Hl = { x: number; y: number; w: number; h: number; t?: number }; // capture px, ring + dim outside from t seconds

export type TrKind = "cut" | "blur" | "whip" | "push" | "mask" | "morph";
type Base = {
  /** [vo line id, word index, offset seconds] or absolute seconds */
  at: readonly [string, number, number?] | number;
  tr?: TrKind;
  /** ribbon index 0..15 (the film's line), omitted on cards */
  idx?: number;
  note?: string;
};
export type UiShot = Base & {
  k: "ui";
  src: string;
  a: Cam;
  b?: Cam;
  cur?: CursorKey[];
  click?: number[];
  hl?: Hl;
  /** a second capture that replaces the first at t seconds (the control's state after the click) */
  swap?: { src: string; t: number };
  win?: readonly [number, number];
  tone?: "stage" | "paper";
  kick?: string;
  dim?: { keys: string[]; label: string; t: number };
  /** retiming of the camera move, seconds */
  ease?: "soft" | "inOut" | "out";
};
export type CardShot = Base & {
  k: "card";
  text: string;
  sub?: string;
  tone?: "stage" | "paper" | "accent";
  size?: number;
  count?: { to: number; dec: number; prefix?: string };
  mode?: "rise" | "fade" | "scale" | "mask";
  rule?: boolean;
};
export type MarkShot = Base & { k: "mark"; sub?: string; big?: boolean };
export type HeroShot = Base & { k: "hero"; src: string; text?: string; kind?: "browser" | "phone" | "both"; src2?: string };
export type Shot = UiShot | CardShot | MarkShot | HeroShot;

const ASPECT = 1440 / 900;
export const WIN_W = 1720;
export const WIN_H = 860;
const WIN_X = 100;
const WIN_Y = 84;

/* ------------------------------------------------------------------ timing */

type VoLine = { id: string; start: number; end: number; words: { w: string; s: number; e: number }[] };
const lines = (vo as { lines: VoLine[] }).lines;
export const TOTAL = Math.round((vo as { total: number }).total * FPS);

export const atSec = (a: Base["at"]): number => {
  if (typeof a === "number") return a;
  const l = lines.find((x) => x.id === a[0]);
  if (!l) throw new Error("no vo line " + a[0]);
  const w = l.words[Math.min(a[1], l.words.length - 1)];
  return w.s + (a[2] ?? -0.12);
};

export type Span = { shot: Shot; from: number; len: number; i: number };
export const spansOf = (shots: Shot[]): Span[] => {
  const starts = shots.map((s) => Math.round(atSec(s.at) * FPS));
  return shots.map((shot, i) => ({ shot, i, from: starts[i], len: (i + 1 < shots.length ? starts[i + 1] : TOTAL) - starts[i] }));
};

const TR_DUR: Record<TrKind, number> = { cut: 0, blur: 7, whip: 8, push: 12, mask: 15, morph: 14 };

/* ------------------------------------------------------------------ the capture window */

const clampCam = (c: Cam, win: readonly [number, number]): Cam => {
  const h = c.w * (win[1] / win[0]) * (ASPECT * 0 + 1);
  // visible height in capture px = w * (win h / win w)
  const vh = h;
  return { w: c.w, cx: Math.min(1440 - c.w / 2, Math.max(c.w / 2, c.cx)), cy: Math.min(900 - vh / 2, Math.max(vh / 2, c.cy)) };
};

/** Map a capture point to window-local px for a camera. */
const mapPt = (c: Cam, win: readonly [number, number], x: number, y: number) => {
  const s = win[0] / c.w;
  return { x: (x - (c.cx - c.w / 2)) * s, y: (y - (c.cy - c.w * (win[1] / win[0]) / 2)) * s, s };
};

const camAt = (u: UiShot, p: number, win: readonly [number, number]): Cam => {
  const a = clampCam(u.a, win);
  const b = clampCam(u.b ?? u.a, win);
  return { cx: lerp(a.cx, b.cx, p), cy: lerp(a.cy, b.cy, p), w: logLerp(a.w, b.w, p) };
};

const UiBody: React.FC<{ u: UiShot; len: number }> = ({ u, len }) => {
  const f = useKitFrame();
  const win = u.win ?? [WIN_W, WIN_H];
  const p = prog(f, 0, Math.max(6, len - 2), u.ease ?? "soft");
  const cam = camAt(u, p, win);
  const m = mapPt(cam, win, 0, 0);
  const src = u.swap && f >= u.swap.t * FPS ? u.swap.src : u.src;
  const paper = u.tone === "paper";
  // cursor
  let cur: { x: number; y: number } | null = null;
  if (u.cur && u.cur.length) {
    const t = f / FPS;
    if (t >= u.cur[0].t) {
      let i = 0;
      while (i < u.cur.length - 1 && t > u.cur[i + 1].t) i++;
      const a = u.cur[i];
      const b = u.cur[Math.min(i + 1, u.cur.length - 1)];
      const q = a === b ? 1 : Math.max(0, Math.min(1, (t - a.t) / Math.max(0.05, b.t - a.t)));
      const e = q * q * (3 - 2 * q);
      const dx = b.x - a.x, dy = b.y - a.y;
      const bow = Math.sin(Math.PI * e) * 0.08;
      cur = { x: lerp(a.x, b.x, e) - dy * bow, y: lerp(a.y, b.y, e) + dx * bow };
    }
  }
  const lastClick = (u.click ?? []).map((c) => Math.round(c * FPS)).filter((c) => c <= f).pop();
  const press = lastClick === undefined ? 0 : 1 - prog(f - lastClick, 0, 5, "out");
  const hl = u.hl;
  const hp = hl ? prog(f, Math.round((hl.t ?? 0) * FPS), 8, "out") : 0;
  const hr = hl ? mapPt(cam, win, hl.x, hl.y) : null;
  const dimOpacity = u.dim ? 1 : 0;
  void dimOpacity;
  const body = (
    <div style={{ position: "absolute", left: WIN_X + (WIN_W - win[0]) / 2, top: WIN_Y + (WIN_H - win[1]) / 2, width: win[0], height: win[1] }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 22, boxShadow: paper ? "0 2px 4px rgba(0,0,0,0.10), 0 24px 60px rgba(60,50,30,0.22)" : "0 2px 4px rgba(0,0,0,0.35), 0 28px 60px rgba(0,0,0,0.5), 0 70px 150px rgba(0,0,0,0.5)" }}>
        <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 22, overflow: "hidden", background: C.paper }}>
          <Img src={staticFile(`cap/${src}.png`)} style={{ position: "absolute", left: m.x, top: m.y, width: 1440 * m.s, height: 900 * m.s, maxWidth: "none" }} />
          {hl && hr ? (
            <div
              style={{
                position: "absolute",
                left: hr.x - 14, top: hr.y - 12, width: hl.w * hr.s + 28, height: hl.h * hr.s + 24,
                borderRadius: 14,
                border: `4px solid ${C.accent}`,
                boxShadow: `0 0 0 3000px rgba(15,15,14,${0.3 * hp})`,
                opacity: hp,
              }}
            />
          ) : null}
          {u.click?.map((c) => {
            const k = u.cur ? [...u.cur].reverse().find((q) => q.t <= c + 0.001) ?? u.cur[0] : null;
            if (!k) return null;
            const q = mapPt(cam, win, k.x, k.y);
            return <ClickRipple key={c} at={Math.round(c * FPS)} x={q.x} y={q.y} />;
          })}
          {cur ? (() => {
            const q = mapPt(cam, win, cur.x, cur.y);
            return <Cursor x={q.x} y={q.y} press={press} size={46} />;
          })() : null}
        </div>
      </div>
    </div>
  );
  return u.dim ? <DimCallout at={Math.round(u.dim.t * FPS)} keys={u.dim.keys} label={u.dim.label} to={0.2}>{body}</DimCallout> : body;
};

/* ------------------------------------------------------------------ shot renderers */

const Kicker: React.FC<{ text?: string; paper: boolean }> = ({ text, paper }) => {
  const f = useKitFrame();
  const p = prog(f, 2, 12, "out");
  if (!text) return null;
  return (
    <div style={{ position: "absolute", left: 104, top: 26, fontFamily: FONT, fontSize: 30, fontWeight: 500, letterSpacing: 0.3, color: paper ? C.ink3 : C.onStage2, opacity: p, transform: `translateY(${(1 - p) * 10}px)` }}>
      {text}
    </div>
  );
};

const CardBody: React.FC<{ c: CardShot }> = ({ c }) => {
  const paper = c.tone === "paper" || c.tone === "accent";
  const f = useKitFrame();
  const size = c.size ?? 11;
  return (
    <>
      {c.rule ? (
        <div style={{ position: "absolute", left: 160, top: 770, width: 1600, height: 80 }}>
          {Array.from({ length: 31 }, (_, d) => (
            <div key={d} style={{ position: "absolute", left: (1600 * d) / 30, top: 0, width: 2, height: d === 27 ? 70 : 34, background: d === 27 ? C.accent : paper ? C.line : C.stageLine, transform: `scaleY(${prog(f, d, 8, "out")})`, transformOrigin: "top" }} />
          ))}
        </div>
      ) : null}
      {c.count ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", display: "flex", flexDirection: "column", fontFamily: FONT, color: paper ? C.ink : C.onStage }}>
          <div style={{ fontSize: 210, fontWeight: 500, letterSpacing: -4, fontFeatureSettings: NUMS }}>
            <span style={{ fontSize: 80, color: C.accent, marginRight: 26, letterSpacing: 0 }}>AED</span>
            <CountUp to={c.count.to} decimals={c.count.dec} dur={22} start={2} />
          </div>
          {c.sub ? <div style={{ fontSize: 44, color: paper ? C.ink3 : C.onStage2, marginTop: 14 }}>{c.sub}</div> : null}
        </AbsoluteFill>
      ) : (
        <TypeLine text={c.text} start={2} mode={c.mode ?? "rise"} sizePct={size} color={paper ? C.ink : C.onStage} accent={paper ? C.accentDeep : C.accent} maxWidthPct={92} underline={{ delayMs: 160, color: paper ? C.accentDeep : C.accent }} />
      )}
    </>
  );
};

const Mark: React.FC<{ s: MarkShot }> = ({ s }) => {
  const f = useKitFrame();
  const p = prog(f, 0, 20, "out");
  const w = s.big ? 1100 : 760;
  return (
    <>
      <Img src={staticFile("brand/mubinflow-wordmark-white.svg")} style={{ position: "absolute", left: 960 - w / 2, top: (s.sub ? 380 : 440) + (1 - p) * 26, width: w, opacity: p }} />
      {s.sub ? <TypeLine text={s.sub} start={8} mode="fade" sizePct={4.4} color={C.onStage2} style={{ top: 600, bottom: 300 }} /> : null}
    </>
  );
};

const Hero: React.FC<{ h: HeroShot; len: number }> = ({ h, len }) => {
  void len;
  return (
    <>
      <CameraPush ratePctPerSec={5} origin={[50, 60]}>
        {h.kind === "phone" ? (
          <DeviceFrame kind="phone" src={`cap/${h.src}.png`} srcAspect={844 / 390} width={400} x={960} y={540} elevation={0.9} scroll={{ from: 0, to: 0.05, start: 0, dur: 80 }} />
        ) : h.kind === "both" ? (
          <>
            <DeviceFrame kind="browser" src={`cap/${h.src}.png`} srcAspect={0.625} width={1060} x={640} y={680} elevation={0.9} />
            <DeviceFrame kind="phone" src={`cap/${h.src2 ?? "phone-home"}.png`} srcAspect={844 / 390} width={300} x={1480} y={640} elevation={0.9} />
          </>
        ) : (
          <DeviceFrame kind="browser" src={`cap/${h.src}.png`} srcAspect={0.625} width={1240} x={960} y={690} elevation={0.9} />
        )}
      </CameraPush>
      {h.text ? <TypeLine text={h.text} start={4} mode="fade" sizePct={4.6} color={C.onStage} style={{ top: 30, bottom: 860 }} /> : null}
    </>
  );
};

const Body: React.FC<{ s: Shot; len: number }> = ({ s, len }) => {
  const paper = (s.k === "ui" || s.k === "card") && (s.tone === "paper" || s.tone === "accent");
  return (
    <Stage tone={paper ? "paper" : "stage"} light={s.k === "mark" || s.k === "card" ? 0.5 : 0.7}>
      {s.k === "card" && s.tone === "accent" ? <AbsoluteFill style={{ background: C.accent }} /> : null}
      {s.k === "ui" ? (
        <>
          <UiBody u={s} len={len} />
          <Kicker text={s.kick} paper={paper} />
        </>
      ) : s.k === "card" ? (
        <CardBody c={s} />
      ) : s.k === "mark" ? (
        <Mark s={s} />
      ) : (
        <Hero h={s} len={len} />
      )}
      {s.idx !== undefined ? <Ribbon index={s.idx} dark={!paper} /> : null}
      {s.k === "ui" || s.k === "hero" ? <SampleTag color={paper ? C.ink3 : C.onStage2} /> : null}
    </Stage>
  );
};

/** In-shot entrance for a blur transition: the new picture arrives soft and settles (no cross-fade; the first frame is already the new picture). */
const BlurIn: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useKitFrame();
  const p = prog(f, 0, TR_DUR.blur, "out");
  const px = (1 - p) * 16;
  return <AbsoluteFill style={{ filter: px > 0.3 ? `blur(${px}px)` : undefined, transform: `scale(${1 + (1 - p) * 0.035})` }}>{children}</AbsoluteFill>;
};

/** Region of the previous shot's window that the next shot's camera frames: used by the share-element morph. */
const morphRect = (prev: Shot | undefined, cur: UiShot): { x: number; y: number; w: number; h: number } => {
  const win = cur.win ?? [WIN_W, WIN_H];
  if (prev && prev.k === "ui" && prev.src === cur.src) {
    const pw = prev.win ?? [WIN_W, WIN_H];
    const pc = clampCam(prev.b ?? prev.a, pw);
    const cc = clampCam(cur.a, win);
    const tl = mapPt(pc, pw, cc.cx - cc.w / 2, cc.cy - (cc.w * (win[1] / win[0])) / 2);
    const s = tl.s;
    const x = (WIN_X + (WIN_W - pw[0]) / 2 + tl.x) / 19.2;
    const y = (WIN_Y + (WIN_H - pw[1]) / 2 + tl.y) / 10.8;
    return { x: Math.max(0, x), y: Math.max(0, y), w: Math.min(100, (cc.w * s) / 19.2), h: Math.min(100, (cc.w * (win[1] / win[0]) * s) / 10.8) };
  }
  return { x: 30, y: 28, w: 40, h: 36 };
};

export const ShotView: React.FC<{ spans: Span[]; i: number }> = ({ spans, i }) => {
  const sp = spans[i];
  const prev = spans[i - 1];
  const f = useKitFrame();
  const tr = sp.shot.tr ?? "cut";
  const dur = TR_DUR[tr];
  const cur = <Body s={sp.shot} len={sp.len} />;
  if (tr === "cut" || !prev || f >= dur) return tr === "blur" && f < dur ? <BlurIn>{cur}</BlurIn> : cur;
  if (tr === "blur") return <BlurIn>{cur}</BlurIn>;
  const a = (
    <FrameShift by={prev.len}>
      <Body s={prev.shot} len={prev.len} />
    </FrameShift>
  );
  if (tr === "whip") return <WhipPan a={a} b={cur} dur={dur} direction="left" />;
  if (tr === "push") return <PushSlide a={a} b={cur} dur={dur} direction="left" />;
  if (tr === "mask") return <MaskWipe a={a} b={cur} dur={dur} direction="right" />;
  return <ShareElementMorph a={a} b={cur} dur={dur} rect={sp.shot.k === "ui" ? morphRect(prev.shot, sp.shot) : { x: 30, y: 28, w: 40, h: 36 }} />;
};

export const ShotFilm: React.FC<{ shots: Shot[] }> = ({ shots }) => {
  const spans = spansOf(shots);
  return (
    <>
      {spans.map((s, i) => (
        <Sequence key={i} from={s.from} durationInFrames={Math.max(1, s.len)} layout="none">
          <ShotView spans={spans} i={i} />
        </Sequence>
      ))}
    </>
  );
};
