import React from "react";
import { AbsoluteFill, Img, Sequence, staticFile } from "remotion";
import { ClickRipple, Cursor, lerp, logLerp, prog, useKitFrame } from "../kit";
import { FONT, FPS, H, M, NUMS, TOTAL_FRAMES, W } from "./theme";
import { At, fr } from "./time";
import panelCorners from "./data/b_panel_corners.json";
import phoneCorners from "./data/b_phone_corners.json";
import chainNodes from "./data/c_nodes.json";
import have from "./data/have.json";

/* =============================================================== shot model
 * One idea per shot. Every product shot is a crop of a capture (real app or video-only screen, both 2x),
 * framed on the figure or control the spoken line is about. All motion is a pure function of the frame.
 */

/** Camera on a capture: centre and visible width in page px (the page is 1440x900 unless `vp` says otherwise). */
export type Cam = readonly [cx: number, cy: number, w: number];
export type Rect = readonly [x: number, y: number, w: number, h: number];
type Base = {
  /** scene number 1..9 and a short slug: the still is named NN-<scene>-<slug>.png */
  scene: number;
  slug: string;
  at: At;
  /** on-screen copy (headline above the window); `copyKeep` shows it already settled (carried from the previous shot) */
  copy?: string;
  copyKeep?: boolean;
  /** small fixed reference tag, top right (the PRO case reference) */
  tag?: string;
  tagState?: string;
  note?: string;
  /** where in the shot the Gate 1 still is taken (0..1, default 0.72) */
  stillAt?: number;
};
export type Swap = { src: string; t: number };
export type Hl = { r: Rect; t?: number; until?: number; label?: string };
export type UiShot = Base & {
  k: "ui";
  src: string;
  /** later states of the same screen, each replacing the one before at t seconds into the shot (in place) */
  swaps?: Swap[];
  a: Cam;
  b?: Cam;
  /** the camera holds `a` until mv[0] seconds, then travels to `b` by mv[1] (default: the whole shot) */
  mv?: readonly [number, number];
  vp?: readonly [number, number];
  cur?: readonly (readonly [t: number, x: number, y: number])[];
  click?: number[];
  hl?: Hl[];
  /** 2.5D depth: rotateX/rotateY in degrees at the start and end of the shot */
  tilt?: readonly [number, number, number, number];
  /** a text line drawn under the window (plain store names, a rule source) */
  under?: string;
};
export type FlowShot = Base & { k: "flow"; mode: "draw" | "words" | "question" | "converge" };
export type Seq3dShot = Base & { k: "3d"; seq: "a" | "c" | "d"; f0: number; f1: number; label?: { text: string; node: number; t: number } };
export type PinShot = Base & { k: "pin"; variant: "panel" | "phone"; src: string; swaps?: Swap[]; f0: number; f1: number; under?: string };
export type Panel = { src: string; cam: Cam; box: Rect; delay?: number; label?: string; vp?: readonly [number, number]; lit?: number };
export type MultiShot = Base & { k: "multi"; panels: Panel[] };
export type MarkShot = Base & { k: "mark"; sub?: string };
export type EndShot = Base & { k: "end" };
export type Shot = UiShot | FlowShot | Seq3dShot | PinShot | MultiShot | MarkShot | EndShot;

export type Span = { shot: Shot; from: number; len: number; i: number };
export const spansOf = (shots: Shot[]): Span[] => {
  const starts = shots.map((s) => fr(s.at));
  return shots.map((shot, i) => ({ shot, i, from: starts[i], len: (i + 1 < shots.length ? starts[i + 1] : TOTAL_FRAMES) - starts[i] }));
};

/* =============================================================== stage */

export const Stage90: React.FC<{ children?: React.ReactNode; light?: number }> = ({ children, light = 1 }) => (
  <AbsoluteFill style={{ backgroundColor: M.ink }}>
    <AbsoluteFill style={{ background: `radial-gradient(1500px 900px at 28% 16%, rgba(201,204,209,${0.085 * light}) 0%, rgba(201,204,209,0) 72%)` }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0) 62%, rgba(4,6,9,0.42) 100%)", pointerEvents: "none" }} />
    {children}
  </AbsoluteFill>
);

/* =============================================================== type */

/** Headline: words rise and settle one after another (2 frames apart). `keep` draws it settled. */
export const Copy: React.FC<{ text: string; x?: number; y?: number; size?: number; start?: number; keep?: boolean; color?: string; weight?: number; align?: "left" | "center"; width?: number }> = ({
  text, x = 110, y = 44, size = 54, start = 3, keep = false, color = M.paper, weight = 500, align = "left", width = 1500,
}) => {
  const f = useKitFrame();
  const words = text.split(" ");
  return (
    <div style={{ position: "absolute", left: align === "center" ? (W - width) / 2 : x, top: y, width, textAlign: align, fontFamily: FONT, fontSize: size, fontWeight: weight, letterSpacing: -0.012 * size, lineHeight: 1.2, color }}>
      {words.map((w, i) => {
        const p = keep ? 1 : prog(f, start + i * 2, 9, "out");
        return (
          <span key={i} style={{ display: "inline-block", whiteSpace: "pre", opacity: p, transform: `translateY(${(1 - p) * size * 0.28}px)` }}>
            {w + (i < words.length - 1 ? " " : "")}
          </span>
        );
      })}
    </div>
  );
};

const SampleTag: React.FC = () => (
  <div style={{ position: "absolute", right: 110, bottom: 26, fontFamily: FONT, fontSize: 24, color: M.g500, letterSpacing: 0.2 }}>Sample data · Zarqan Demo Bank</div>
);

/** The film's line: six stations, the current one lit; a warm head marks where the story is. */
export const STATIONS = ["People", "PRO", "Payroll", "The working", "The books", "Reach"] as const;
const Ribbon: React.FC<{ index: number; first: boolean }> = ({ index, first }) => {
  const f = useKitFrame();
  const x0 = 110, x1 = 1250, y = 1042, n = STATIONS.length;
  const step = (x1 - x0) / (n - 1);
  const p = first ? prog(f, 0, 16, "inOut") : 1;
  const head = x0 + step * (index - 1 + p);
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: x0, top: y, width: x1 - x0, height: 2, background: M.hair }} />
      <div style={{ position: "absolute", left: x0, top: y, width: Math.max(0, head - x0), height: 2, background: M.g300 }} />
      {STATIONS.map((s, i) => {
        const on = i < index || (i === index && p > 0.9);
        return (
          <React.Fragment key={s}>
            <div style={{ position: "absolute", left: x0 + step * i - 3, top: y - 2, width: 6, height: 6, borderRadius: 3, background: on ? M.paper : M.hair }} />
            <div style={{ position: "absolute", left: x0 + step * i - 100, width: 200, top: y - 38, textAlign: i === 0 ? "left" : "center", paddingLeft: i === 0 ? 100 : 0, boxSizing: "border-box", fontFamily: FONT, fontSize: 22, fontWeight: i === index ? 500 : 400, color: i === index ? M.paper : M.g500, letterSpacing: 0.2 }}>
              <span style={{ marginLeft: i === 0 ? -3 : 0 }}>{s}</span>
            </div>
          </React.Fragment>
        );
      })}
      <div style={{ position: "absolute", left: head - 5, top: y - 4, width: 10, height: 10, borderRadius: 5, background: M.accent }} />
    </div>
  );
};

const RefTag: React.FC<{ text: string; state?: string }> = ({ text, state }) => (
  <div style={{ position: "absolute", right: 110, top: 50, display: "flex", alignItems: "center", gap: 14, fontFamily: FONT, fontFeatureSettings: NUMS }}>
    {state ? <span style={{ fontSize: 28, color: M.g300 }}>{state}</span> : null}
    <span style={{ fontSize: 30, fontWeight: 500, color: M.paper, border: `1.5px solid ${M.g500}`, borderRadius: 8, padding: "6px 14px", letterSpacing: 0.4 }}>{text}</span>
  </div>
);

/* =============================================================== the capture window */

export const WIN: Rect = [110, 150, 1700, 800];
const shadowDeep = "0 2px 4px rgba(0,0,0,0.4), 0 26px 60px rgba(0,0,0,0.5), 0 70px 150px rgba(0,0,0,0.45)";

const clampCam = (c: Cam, box: Rect, vp: readonly [number, number]): Cam => {
  const w = Math.min(c[2], vp[0]);
  const vh = Math.min(vp[1], w * (box[3] / box[2]));
  return [Math.min(vp[0] - w / 2, Math.max(w / 2, c[0])), Math.min(vp[1] - vh / 2, Math.max(vh / 2, c[1])), w];
};

/** A crop of a capture drawn in `box` (frame px). Children get a mapper from page px to box px (for overlays). */
const Crop: React.FC<{ src: string; later?: { src: string; p: number }[]; cam: Cam; box: Rect; vp?: readonly [number, number]; radius?: number; children?: (m: (x: number, y: number) => { x: number; y: number; s: number }) => React.ReactNode }> = ({
  src, later = [], cam, box, vp = [1440, 900], radius = 18, children,
}) => {
  const c = clampCam(cam, box, vp);
  const s = box[2] / c[2];
  const ox = -(c[0] - c[2] / 2) * s;
  const oy = -(c[1] - (box[3] / s) / 2) * s;
  const map = (x: number, y: number) => ({ x: ox + x * s, y: oy + y * s, s });
  const img = (name: string, opacity: number, key: string) => (
    <Img key={key} src={staticFile(`cap/${name}.png`)} style={{ position: "absolute", left: ox, top: oy, width: vp[0] * s, height: vp[1] * s, maxWidth: "none", opacity }} />
  );
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: box[2], height: box[3], borderRadius: radius, overflow: "hidden", background: M.paper }}>
      {img(src, 1, "base")}
      {later.map((l, i) => (l.p > 0 ? img(l.src, l.p, "l" + i) : null))}
      {children ? children(map) : null}
    </div>
  );
};

const swapsAt = (swaps: Swap[] | undefined, f: number) => (swaps ?? []).map((s) => ({ src: s.src, p: prog(f, Math.round(s.t * FPS), 5, "inOut") }));

const UiBody: React.FC<{ u: UiShot; len: number }> = ({ u, len }) => {
  const f = useKitFrame();
  const p = u.mv ? prog(f, Math.round(u.mv[0] * FPS), Math.max(4, Math.round((u.mv[1] - u.mv[0]) * FPS)), "inOut") : prog(f, 0, Math.max(8, len + 6), "soft");
  const a = u.a, b = u.b ?? u.a;
  const cam: Cam = [lerp(a[0], b[0], p), lerp(a[1], b[1], p), logLerp(a[2], b[2], p)];
  const t = f / FPS;
  let cur: { x: number; y: number } | null = null;
  if (u.cur && u.cur.length && t >= u.cur[0][0]) {
    let i = 0;
    while (i < u.cur.length - 1 && t > u.cur[i + 1][0]) i++;
    const k0 = u.cur[i], k1 = u.cur[Math.min(i + 1, u.cur.length - 1)];
    const q = k0 === k1 ? 1 : Math.max(0, Math.min(1, (t - k0[0]) / Math.max(0.05, k1[0] - k0[0])));
    const e = q * q * (3 - 2 * q);
    const dx = k1[1] - k0[1], dy = k1[2] - k0[2];
    const bow = Math.sin(Math.PI * e) * 0.07;
    cur = { x: lerp(k0[1], k1[1], e) - dy * bow, y: lerp(k0[2], k1[2], e) + dx * bow };
  }
  const lastClick = (u.click ?? []).map((c) => Math.round(c * FPS)).filter((c) => c <= f).pop();
  const press = lastClick === undefined ? 0 : 1 - prog(f - lastClick, 0, 5, "out");
  const tilt = u.tilt ?? [0, 0, 0, 0];
  const rx = lerp(tilt[0], tilt[2], p), ry = lerp(tilt[1], tilt[3], p);
  const enter = prog(f, 0, 10, "out");
  return (
    <div style={{ position: "absolute", left: WIN[0], top: WIN[1], width: WIN[2], height: WIN[3], perspective: 2600 }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 18, boxShadow: shadowDeep, transform: `rotateX(${rx}deg) rotateY(${ry}deg) scale(${lerp(0.985, 1, enter)})`, transformOrigin: "50% 50%" }}>
        <Crop src={u.src} later={swapsAt(u.swaps, f)} cam={cam} box={WIN} vp={u.vp}>
          {(m) => (
            <>
              {(u.hl ?? []).map((h, i) => {
                const hp = prog(f, Math.round((h.t ?? 0) * FPS), 8, "out") * (h.until !== undefined ? 1 - prog(f, Math.round(h.until * FPS), 6, "out") : 1);
                if (hp <= 0) return null;
                const q = m(h.r[0], h.r[1]);
                return (
                  <div key={i} style={{ position: "absolute", left: q.x - 12, top: q.y - 10, width: h.r[2] * q.s + 24, height: h.r[3] * q.s + 20, borderRadius: 14, border: `3px solid ${M.accent}`, boxShadow: `0 0 0 4000px rgba(16,21,28,${0.34 * hp})`, opacity: hp }} />
                );
              })}
              {(u.click ?? []).map((c) => {
                const k = u.cur ? [...u.cur].reverse().find((q) => q[0] <= c + 0.001) ?? u.cur[0] : null;
                if (!k) return null;
                const q = m(k[1], k[2]);
                return <ClickRipple key={c} at={Math.round(c * FPS)} x={q.x} y={q.y} color={M.ink} />;
              })}
              {cur ? <Cursor x={m(cur.x, cur.y).x} y={m(cur.x, cur.y).y} press={press} size={44} /> : null}
            </>
          )}
        </Crop>
      </div>
      {u.under ? <Under text={u.under} /> : null}
    </div>
  );
};

const Under: React.FC<{ text: string }> = ({ text }) => {
  const f = useKitFrame();
  const p = prog(f, 8, 10, "out");
  return <div style={{ position: "absolute", left: 0, right: 0, top: WIN[3] + 22, textAlign: "center", fontFamily: FONT, fontSize: 28, color: M.g300, opacity: p, letterSpacing: 0.2 }}>{text}</div>;
};

/* =============================================================== composite of several windows */

const MultiBody: React.FC<{ s: MultiShot }> = ({ s }) => {
  const f = useKitFrame();
  return (
    <>
      {s.panels.map((pn, i) => {
        const p = prog(f, (pn.delay ?? i * 3), 12, "out");
        const lit = pn.lit === undefined ? 1 : lerp(0.45, 1, prog(f, Math.round(pn.lit * FPS), 6, "out"));
        return (
          <div key={i} style={{ position: "absolute", left: pn.box[0], top: pn.box[1] + (1 - p) * 46, width: pn.box[2], height: pn.box[3], opacity: p }}>
            <div style={{ width: "100%", height: "100%", borderRadius: 16, boxShadow: shadowDeep, opacity: lit }}>
              <Crop src={pn.src} cam={pn.cam} box={[0, 0, pn.box[2], pn.box[3]]} vp={pn.vp} radius={16} />
            </div>
            {pn.label ? <div style={{ position: "absolute", left: 2, top: -46, fontFamily: FONT, fontSize: 30, fontWeight: 500, color: lit > 0.9 ? M.paper : M.g500 }}>{pn.label}</div> : null}
          </div>
        );
      })}
    </>
  );
};

/* =============================================================== the flow line (scenes 01 and 02, no product) */

const THREAD_Y = [300, 540, 780];
const threadPath = (i: number, spread: number) => {
  const y = 540 + (THREAD_Y[i] - 540) * spread;
  return `M -40 540 L 420 540 C 700 540, 760 ${y}, 1040 ${y} L 1960 ${y}`;
};
const WORDS = [
  { text: "Hours.", x: 1130, i: 0, t: 0.15 },
  { text: "Leave.", x: 1250, i: 1, t: 0.75 },
  { text: "Salaries.", x: 1370, i: 2, t: 1.35 },
];

const FlowBody: React.FC<{ s: FlowShot; len: number }> = ({ s, len }) => {
  const f = useKitFrame();
  const line = (d: string, draw: number, key: string, opacity = 1, width = 3) => (
    <path key={key} d={d} pathLength={1} fill="none" stroke={M.paper} strokeWidth={width} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - draw} opacity={opacity} />
  );
  if (s.mode === "draw") {
    const p = prog(f, 2, len - 4, "inOut");
    const spread = prog(f, len * 0.45, len * 0.55, "out");
    return (
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {[0, 1, 2].map((i) => line(threadPath(i, spread), p, "t" + i, i === 1 ? 1 : 0.85))}
      </svg>
    );
  }
  if (s.mode === "words") {
    const drift = prog(f, 0, len, "linear");
    return (
      <>
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {[0, 1, 2].map((i) => line(threadPath(i, 1 + 0.08 * drift), 1, "t" + i, 0.5, 2.5))}
        </svg>
        {WORDS.map((w) => {
          const p = prog(f, Math.round(w.t * FPS), 8, "out");
          const y = 540 + (THREAD_Y[w.i] - 540) * (1 + 0.08 * drift);
          return (
            <div key={w.text} style={{ position: "absolute", left: w.x - 400 + w.i * 0, top: y - 150, width: 700, fontFamily: FONT, fontSize: 104, fontWeight: 500, letterSpacing: -2.5, color: M.paper, opacity: p, transform: `translateY(${(1 - p) * 26}px)` }}>
              {w.text}
            </div>
          );
        })}
        <Ruler />
      </>
    );
  }
  if (s.mode === "question") {
    const p = prog(f, 2, 12, "out");
    const u = prog(f, 12, 14, "inOut");
    return (
      <>
        <div style={{ position: "absolute", left: 0, right: 0, top: 440, textAlign: "center", fontFamily: FONT, fontSize: 124, fontWeight: 500, letterSpacing: -3.4, color: M.paper, opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>
          Why is it <span style={{ position: "relative", display: "inline-block" }}>this<span style={{ position: "absolute", left: 0, bottom: -6, height: 5, width: `${u * 100}%`, background: M.accent, borderRadius: 3 }} /></span> number?
        </div>
        <Ruler />
      </>
    );
  }
  // converge: the three threads pull into one line that runs to the centre of the frame
  const p = prog(f, 0, len - 2, "inOut");
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      {[0, 1, 2].map((i) => {
        const y = 540 + (THREAD_Y[i] - 540) * (1 - p);
        return <path key={i} d={`M -40 ${y} C 500 ${y}, 620 540, 960 540 L 1960 540`} fill="none" stroke={M.paper} strokeWidth={3} strokeLinecap="round" opacity={i === 1 ? 1 : 0.85 - 0.3 * p} />;
      })}
      <circle cx={lerp(420, 1500, p)} cy={540} r={7} fill={M.accent} />
    </svg>
  );
};

/** The month ruler along the bottom edge: 30 ticks, payday marked. */
const Ruler: React.FC = () => {
  const f = useKitFrame();
  return (
    <div style={{ position: "absolute", left: 160, top: 960, width: 1600, height: 60 }}>
      {Array.from({ length: 31 }, (_, d) => (
        <div key={d} style={{ position: "absolute", left: (1600 * d) / 30, top: 0, width: 2, height: d === 27 ? 44 : d % 7 === 0 ? 26 : 16, background: d === 27 ? M.accent : M.g700, transform: `scaleY(${prog(f, d * 0.5, 8, "out")})`, transformOrigin: "top" }} />
      ))}
    </div>
  );
};

/* =============================================================== Blender layers */

/** Frames of each sequence that exist on disk (written by scripts/sync3d.mjs). Gate 1 has key stills only. */
export const HAVE = have as unknown as Record<string, number[]>;
const nearest = (key: string, n: number) => {
  const h = HAVE[key] ?? [];
  if (!h.length) return n;
  return h.reduce((best, x) => (Math.abs(x - n) < Math.abs(best - n) ? x : best), h[0]);
};
const pad = (n: number) => String(n).padStart(4, "0");
const seqFrame = (f: number, len: number, f0: number, f1: number) => Math.round(lerp(f0, f1, Math.max(0, Math.min(1, f / Math.max(1, len - 1)))));

const Seq3dBody: React.FC<{ s: Seq3dShot; len: number }> = ({ s, len }) => {
  const f = useKitFrame();
  const n = nearest(s.seq, seqFrame(f, len, s.f0, s.f1));
  const nodes = (chainNodes as unknown as { frames: Record<string, { centre: [number, number]; bbox: [number, number, number, number] }[]> }).frames[String(n)];
  const lp = s.label ? prog(f, Math.round(s.label.t * FPS), 8, "out") : 0;
  const node = s.label && nodes ? nodes[s.label.node] : null;
  return (
    <>
      <Img src={staticFile(`3d/${s.seq}/${s.seq}_${pad(n)}.png`)} style={{ position: "absolute", inset: 0, width: W, height: H }} />
      {s.label && node ? (
        <div style={{ position: "absolute", left: (node.bbox[2] + 0.02) * W, top: node.centre[1] * H - 26, display: "flex", alignItems: "center", gap: 14, fontFamily: FONT, fontSize: 40, fontWeight: 500, color: M.paper, opacity: lp, transform: `translateX(${(1 - lp) * 18}px)` }}>
          <span style={{ width: 14, height: 14, borderRadius: 7, background: "#7fbf9c" }} />
          {s.label.text}
        </div>
      ) : null}
    </>
  );
};

/** matrix3d that maps a w x h box at the origin onto four points (tl, tr, br, bl) in px. */
const quadMatrix = (w: number, h: number, q: number[][]): string => {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / den, hh = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, ff = y0;
  // unit square -> quad is [[a,b,c],[d,e,ff],[g,hh,1]]; scale the columns by 1/w and 1/h for a w x h box
  return `matrix3d(${a / w},${d / w},0,${g / w}, ${b / h},${e / h},0,${hh / h}, 0,0,1,0, ${c},${ff},0,1)`;
};

const PinBody: React.FC<{ s: PinShot; len: number }> = ({ s, len }) => {
  const f = useKitFrame();
  const key = "b_" + s.variant;
  const n = nearest(key, seqFrame(f, len, s.f0, s.f1));
  const table = (s.variant === "panel" ? panelCorners : phoneCorners) as unknown as { frames: Record<string, number[][]> };
  const q = table.frames[String(n)];
  const vp = s.variant === "panel" ? [1440, 900] : [390, 844];
  const later = swapsAt(s.swaps, f);
  return (
    <>
      <Img src={staticFile(`3d/b/${key}_${pad(n)}.png`)} style={{ position: "absolute", inset: 0, width: W, height: H }} />
      {q ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: vp[0], height: vp[1], transformOrigin: "0 0", transform: quadMatrix(vp[0], vp[1], q.map(([x, y]) => [x * W, y * H])), mixBlendMode: "multiply", overflow: "hidden" }}>
          <Img src={staticFile(`cap/${s.src}.png`)} style={{ position: "absolute", inset: 0, width: vp[0], height: vp[1] }} />
          {later.map((l, i) => (l.p > 0 ? <Img key={i} src={staticFile(`cap/${l.src}.png`)} style={{ position: "absolute", inset: 0, width: vp[0], height: vp[1], opacity: l.p }} /> : null))}
        </div>
      ) : null}
      {(HAVE[key + "_glass"] ?? []).includes(n) ? <Img src={staticFile(`3d/b/${key}_glass_${pad(n)}.png`)} style={{ position: "absolute", inset: 0, width: W, height: H, mixBlendMode: "screen" }} /> : null}
      {s.under ? (
        <div style={{ position: "absolute", left: 1200, top: 470, width: 560, fontFamily: FONT, fontSize: 36, lineHeight: 1.5, color: M.g300, letterSpacing: 0.2, opacity: prog(f, 8, 10, "out") }}>{s.under.split("  ·  ").map((t, i) => <div key={i} style={{ color: i === 0 ? M.paper : M.g300, fontWeight: i === 0 ? 500 : 400 }}>{t}</div>)}</div>
      ) : null}
    </>
  );
};

/* =============================================================== wordmark and end card */

const MarkBody: React.FC<{ s: MarkShot }> = ({ s }) => {
  const f = useKitFrame();
  const p = prog(f, 0, 14, "out");
  return (
    <>
      <Img src={staticFile("brand/mubinflow-wordmark-paper.svg")} style={{ position: "absolute", left: W / 2 - 400, top: 440 + (1 - p) * 18, width: 800, opacity: p }} />
      {s.sub ? <Copy text={s.sub} align="center" y={600} size={40} weight={400} color={M.g300} start={6} width={1400} /> : null}
    </>
  );
};

const EndBody: React.FC = () => {
  const f = useKitFrame();
  const p = prog(f, 0, 12, "out");
  const line = prog(f, 10, 18, "inOut");
  return (
    <>
      <Img src={staticFile("brand/mubinflow-wordmark-paper.svg")} style={{ position: "absolute", left: W / 2 - 400, top: 330, width: 800, opacity: p }} />
      <div style={{ position: "absolute", left: W / 2 - 400 * line, top: 482, width: 800 * line, height: 2, background: M.hair }} />
      <Copy text="People. Time. Pay. In flow." align="center" y={522} size={64} start={10} width={1400} />
      <Copy text="HR, payroll and finance, designed for UAE businesses." align="center" y={624} size={34} weight={400} color={M.g300} start={20} width={1400} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 920, textAlign: "center", fontFamily: FONT, fontSize: 28, color: M.g500, letterSpacing: 0.4, opacity: prog(f, 34, 12, "out") }}>Discover MubinFlow</div>
    </>
  );
};

/* =============================================================== assembly */

const Body: React.FC<{ sp: Span; prev?: Span }> = ({ sp, prev }) => {
  const s = sp.shot;
  const product = s.k === "ui" || s.k === "pin" || s.k === "multi";
  const station = s.scene >= 3 && s.scene <= 8 ? s.scene - 3 : -1;
  const firstOfScene = !prev || prev.shot.scene !== s.scene;
  return (
    <Stage90 light={s.k === "flow" ? 0.6 : 1}>
      {s.k === "ui" ? <UiBody u={s} len={sp.len} /> : null}
      {s.k === "multi" ? <MultiBody s={s} /> : null}
      {s.k === "flow" ? <FlowBody s={s} len={sp.len} /> : null}
      {s.k === "3d" ? <Seq3dBody s={s} len={sp.len} /> : null}
      {s.k === "pin" ? <PinBody s={s} len={sp.len} /> : null}
      {s.k === "mark" ? <MarkBody s={s} /> : null}
      {s.k === "end" ? <EndBody /> : null}
      {s.copy ? <Copy text={s.copy} keep={s.copyKeep} {...(s.k === "pin" ? { y: 22, size: 46 } : {})} /> : null}
      {s.tag ? <RefTag text={s.tag} state={s.tagState} /> : null}
      {station >= 0 ? <Ribbon index={station} first={firstOfScene} /> : null}
      {product || (s.k === "3d" && s.seq === "c") ? <SampleTag /> : null}
    </Stage90>
  );
};

export const ShotFilm: React.FC<{ shots: Shot[] }> = ({ shots }) => {
  const spans = spansOf(shots);
  return (
    <>
      {spans.map((sp, i) => (
        <Sequence key={i} from={sp.from} durationInFrames={Math.max(1, sp.len)} layout="none">
          <Body sp={sp} prev={spans[i - 1]} />
        </Sequence>
      ))}
    </>
  );
};
