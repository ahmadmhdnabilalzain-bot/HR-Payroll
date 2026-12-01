import React from "react";
import { AbsoluteFill, Freeze, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig, Easing, random } from "remotion";

/* The main film (treatment v3). Every beat is a pure function of the frame and of the canvas size, so the same
 * beat lays itself out for 16:9 (1920x1080) and 9:16 (1080x1920). Times inside a beat are seconds from its start. */

export const C = { ink: "#10151c", deep: "#0b0f14", paper: "#f4f6f8", g3: "#c9ccd1", g5: "#868c95", g7: "#5b6068", hair: "#2b3440", warm: "#F0B65A" } as const;
export const FONT = '"IBM Plex Sans", system-ui, sans-serif';
export const NUMS = '"tnum" 1, "lnum" 1';
export const FPS = 24;

export const useL = () => {
  const { width: W, height: H } = useVideoConfig();
  const f = useCurrentFrame();
  const tall = H > W;
  return { W, H, tall, f, t: f / FPS, u: tall ? W / 1080 : W / 1920 };
};
const E = { out: Easing.out(Easing.cubic), io: Easing.inOut(Easing.cubic), soft: Easing.bezier(0.2, 0.7, 0.2, 1), back: Easing.out(Easing.back(1.6)) };
/** progress 0..1 from second t0 over dur seconds */
export const pr = (t: number, t0: number, dur: number, e: keyof typeof E = "out") =>
  E[e](interpolate(t, [t0, t0 + Math.max(1e-4, dur)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/* ------------------------------------------------------------------ stage, grain, tags */

export const Grain: React.FC<{ o?: number }> = ({ o = 0.06 }) => {
  const f = useCurrentFrame();
  const x = Math.floor(random("gx" + f) * 256), y = Math.floor(random("gy" + f) * 256);
  return <AbsoluteFill style={{ backgroundImage: `url(${staticFile("main/noise.png")})`, backgroundPosition: `${x}px ${y}px`, opacity: o, mixBlendMode: "overlay", pointerEvents: "none" }} />;
};
export const Stage: React.FC<{ children?: React.ReactNode; light?: number }> = ({ children, light = 1 }) => (
  <AbsoluteFill style={{ backgroundColor: C.ink }}>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 60% at 30% 18%, rgba(201,204,209,${0.085 * light}) 0%, rgba(201,204,209,0) 72%)` }} />
    {children}
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 78% 78% at 50% 50%, rgba(0,0,0,0) 58%, rgba(4,6,9,0.5) 100%)", pointerEvents: "none" }} />
    <Grain />
  </AbsoluteFill>
);
export const FadeIn: React.FC<{ children: React.ReactNode; dur?: number }> = ({ children, dur = 0.25 }) => {
  const { t } = useL();
  return <AbsoluteFill style={{ opacity: pr(t, 0, dur) }}>{children}</AbsoluteFill>;
};
export const SampleTag: React.FC = () => {
  const { tall, u } = useL();
  return <div style={{ position: "absolute", right: tall ? undefined : 110, left: tall ? 0 : undefined, width: tall ? "100%" : undefined, textAlign: tall ? "center" : "right", bottom: tall ? 120 * u : 40, fontFamily: FONT, fontSize: 22 * (tall ? u * 1.2 : 1), color: C.g5, letterSpacing: 0.2 }}>Sample data · Zarqan Demo Bank</div>;
};
/** Kicker + headline + sub. wide: left column; tall: top block, centred. */
export const Head: React.FC<{ kicker?: string; lines: string[]; sub?: string; at?: number; y?: number }> = ({ kicker, lines, sub, at = 0.2, y }) => {
  const { tall, t, W, H } = useL();
  const size = tall ? 78 : 84;
  const st: React.CSSProperties = tall
    ? { left: 70, width: W - 140, top: y ?? H * 0.13, textAlign: "center" }
    : { left: 110, width: 760, top: y ?? 320, textAlign: "left" };
  return (
    <div style={{ position: "absolute", fontFamily: FONT, color: C.paper, ...st }}>
      {kicker ? <div style={{ fontSize: tall ? 26 : 24, letterSpacing: 3.2, textTransform: "uppercase", color: C.g5, fontWeight: 500, marginBottom: 26, opacity: pr(t, at, 0.4) }}>{kicker}</div> : null}
      {lines.map((ln, i) => {
        const p = pr(t, at + 0.08 + i * 0.14, 0.5, "soft");
        return <div key={i} style={{ fontSize: size, fontWeight: 500, lineHeight: 1.1, letterSpacing: -2.1, opacity: p, transform: `translateY(${(1 - p) * 26}px)`, filter: `blur(${(1 - p) * 6}px)` }}>{ln}</div>;
      })}
      {sub ? <div style={{ fontSize: tall ? 34 : 32, color: C.g3, marginTop: 28, opacity: pr(t, at + 0.5, 0.5) }}>{sub}</div> : null}
    </div>
  );
};
/** The film's line: an SVG path drawn to `draw` (0..1), with the warm head at its end. */
export const Line: React.FC<{ d: string; draw?: number; o?: number; w?: number; head?: boolean }> = ({ d, draw = 1, o = 0.85, w = 2.5, head = false }) => {
  const { W, H } = useL();
  const ref = React.useRef<SVGPathElement>(null);
  const [pt, setPt] = React.useState<{ x: number; y: number } | null>(null);
  React.useLayoutEffect(() => {
    if (head && ref.current) { const L = ref.current.getTotalLength(); const q = ref.current.getPointAtLength(L * Math.max(0, Math.min(1, draw))); setPt({ x: q.x, y: q.y }); }
  }, [d, draw, head]);
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <path ref={ref} d={d} pathLength={1} fill="none" stroke={C.paper} strokeWidth={w} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - draw} opacity={o} />
      {head && pt && draw > 0.002 ? <circle cx={pt.x} cy={pt.y} r={7} fill={C.warm} /> : null}
    </svg>
  );
};

/* ------------------------------------------------------------------ footage */

export type Clip = { file: string; tin: number; tout: number; fx: number; z?: number; wx?: number };
/** Graded footage. wide: 2.2:1 letterbox. tall: full frame, cropped on the clip's focus. */
export const Footage: React.FC<{ clips: Clip[]; fadeIn?: number; freezeLast?: boolean; dim?: number }> = ({ clips, fadeIn = 0, dim = 0 }) => {
  const { W, H, tall, f, t } = useL();
  let acc = 0;
  const cur = clips.map((c) => { const from = acc; acc += Math.round((c.tout - c.tin) * FPS); return { c, from, len: acc - from }; });
  const k = cur.find((x) => f < x.from + x.len) ?? cur[cur.length - 1];
  const local = Math.min(k.len - 1, Math.max(0, f - k.from));
  const push = 1.02 + 0.045 * (local / Math.max(1, k.len));
  const bar = tall ? 0 : Math.round((H - W / 2.2) / 2);
  return (
    <AbsoluteFill style={{ backgroundColor: "#06080b" }}>
      <AbsoluteFill style={{ top: bar, bottom: bar, height: H - 2 * bar, overflow: "hidden" }}>
        <Freeze frame={Math.round(k.c.tin * FPS) + local}>
          <OffthreadVideo muted src={staticFile(`footage/${k.c.file}`)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: tall ? `${k.c.fx * 100}% 50%` : "50% 42%", transform: `scale(${push * (tall ? 1 : k.c.z ?? 1)})`, transformOrigin: tall ? "50% 50%" : `${(k.c.wx ?? 0.5) * 100}% 50%`, filter: "saturate(0.84) contrast(1.07) brightness(0.93)" }} />
        </Freeze>
        <AbsoluteFill style={{ backgroundColor: C.ink, mixBlendMode: "lighten" }} />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(11,15,20,0.22) 0%, rgba(11,15,20,0) 28%, rgba(11,15,20,0.08) 60%, rgba(11,15,20,0.62) 100%)" }} />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 80% at 50% 50%, rgba(0,0,0,0) 55%, rgba(4,6,9,0.5) 100%)" }} />
        <AbsoluteFill style={{ backgroundColor: C.ink, opacity: dim }} />
      </AbsoluteFill>
      <Grain o={0.09} />
      {fadeIn ? <AbsoluteFill style={{ backgroundColor: "#06080b", opacity: 1 - pr(t, 0, fadeIn, "io") }} /> : null}
    </AbsoluteFill>
  );
};
/** A rendered 3D sequence (mp4 made from the Blender frames), full bleed. */
export const Seq3D: React.FC<{ file: string; frames: number; len: number; zoom?: number; tallZoom?: number; children?: React.ReactNode }> = ({ file, frames, len, zoom = 1, tallZoom, children }) => {
  const { f, t, tall } = useL();
  const n = Math.min(frames - 1, Math.round((f / Math.max(1, len - 1)) * (frames - 1)));
  return (
    <Stage>
      <Freeze frame={n}>
        <OffthreadVideo muted src={staticFile(`3d/main/${file}`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: tall && tallZoom ? "contain" : "cover", mixBlendMode: "lighten", transform: `scale(${tall && tallZoom ? tallZoom : zoom})`, opacity: pr(t, 0, 0.4) }} />
      </Freeze>
      {children}
    </Stage>
  );
};

/* ------------------------------------------------------------------ product proof: a real capture as a card in depth */

export type Region = readonly [x: number, y: number, w: number, h: number];
export const cropStyle = (src: string, r: Region, width: number, vp = 1440): React.CSSProperties => {
  const s = width / r[2];
  // A wide region shown at up to about its own size is drawn from a 1440 px copy: a quarter of the memory of the
  // 2880 px capture, which is what made the headless renderer tile and drop frames. Tight regions keep the full capture.
  const url = r[2] >= 900 && width <= r[2] * 1.15 ? staticFile(`cap1x/${src}.jpg`) : staticFile(`cap/${src}.png`);
  return { backgroundImage: `url(${url})`, backgroundSize: `${vp * s}px auto`, backgroundPosition: `${-r[0] * s}px ${-r[1] * s}px`, backgroundRepeat: "no-repeat" };
};
export const Card3D: React.FC<{
  src: string; region: Region; later?: { src: string; at: number }[]; kicker?: string; lines: string[]; sub?: string; vp?: number;
  back?: { src: string; region: Region }; wideW?: number; children?: (m: (x: number, y: number) => { x: number; y: number; s: number }, w: number, h: number) => React.ReactNode;
  under?: React.ReactNode;
}> = ({ src, region, later = [], kicker, lines, sub, back, wideW = 960, vp = 1440, children, under }) => {
  const { W, H, tall, t } = useL();
  const w = tall ? Math.min(W - 120, 940) : wideW;
  const s = w / region[2];
  const h = region[3] * s;
  const cx = tall ? W / 2 : W - 110 - wideW / 2 - 20;
  const cy = tall ? H * 0.56 : H / 2 + 10;
  const ent = pr(t, 0.05, 0.9, "soft");
  const drift = pr(t, 0, 7, "io");
  const ry = tall ? mix(-26, -6, ent) + drift * 3 : mix(-38, -15, ent) + drift * 4;
  const rx = mix(14, 4.5, ent);
  const sc = mix(0.72, 1, ent) * (1 + 0.03 * drift);
  const tf = `rotateY(${ry}deg) rotateX(${rx}deg) rotateZ(0.5deg) scale(${sc})`;
  const map = (x: number, y: number) => ({ x: (x - region[0]) * s, y: (y - region[1]) * s, s });
  const sweep = mix(-60, 160, pr(t, 0.5, 2.2, "io"));
  return (
    <Stage>
      <Head kicker={kicker} lines={lines} sub={sub} />
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, perspective: 2200, perspectiveOrigin: `${(cx / W) * 100 - 6}% ${(cy / H) * 100 - 4}%` }}>
        {back ? (
          <div style={{ position: "absolute", left: cx - w * 0.2, top: cy - h / 2 - h * 0.62, width: w * 0.9, height: back.region[3] * ((w * 0.9) / back.region[2]), borderRadius: 22, backgroundColor: C.paper, ...cropStyle(back.src, back.region, w * 0.9, vp), transform: `translateZ(-520px) rotateY(${ry - 9}deg) rotateX(${rx}deg) translateY(${(1 - ent) * 60}px)`, filter: "blur(11px) brightness(0.6)", opacity: ent, boxShadow: "0 60px 140px rgba(0,0,0,0.6)" }} />
        ) : null}
        <div style={{ position: "absolute", left: cx - w * 0.48, top: cy + h / 2 + 24, width: w * 0.96, height: 150, background: "radial-gradient(ellipse 50% 50% at 50% 0%, rgba(0,0,0,0.6), rgba(0,0,0,0) 75%)", transform: `rotateY(${ry}deg)`, filter: "blur(12px)", opacity: ent }} />
        <div style={{ position: "absolute", left: cx - w / 2, top: cy - h / 2, width: w, height: h, transform: tf, opacity: pr(t, 0.02, 0.35), filter: `blur(${(1 - ent) * 7}px)` }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 22, overflow: "hidden", backgroundColor: C.paper, boxShadow: "0 2px 4px rgba(0,0,0,0.4), 0 40px 80px rgba(0,0,0,0.55), 0 110px 200px rgba(0,0,0,0.5)" }}>
            <div style={{ position: "absolute", inset: 0, ...cropStyle(src, region, w, vp) }} />
            {later.map((l, i) => <div key={i} style={{ position: "absolute", inset: 0, ...cropStyle(l.src, region, w, vp), opacity: pr(t, l.at, 0.22, "io") }} />)}
            {children ? children(map, w, h) : null}
            <div style={{ position: "absolute", inset: 0, background: `linear-gradient(105deg, rgba(255,255,255,0) ${sweep - 16}%, rgba(255,255,255,0.3) ${sweep}%, rgba(255,255,255,0) ${sweep + 14}%)`, mixBlendMode: "screen" }} />
          </div>
          <div style={{ position: "absolute", inset: 0, borderRadius: 22, border: "1.5px solid rgba(255,255,255,0.5)" }} />
          {under}
        </div>
      </div>
      <SampleTag />
    </Stage>
  );
};
export const Seal: React.FC<{ size: number; text?: string }> = ({ size, text = "SIGNED OFF  ·  TWO PEOPLE  ·" }) => (
  <svg width={size} height={size} viewBox="0 0 210 210">
    <defs>
      <linearGradient id="sealm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#eef0f3" /><stop offset=".5" stopColor="#9aa0a9" /><stop offset="1" stopColor="#dfe2e6" /></linearGradient>
      <path id="sealarc" d="M 105 105 m -74 0 a 74 74 0 1 1 148 0 a 74 74 0 1 1 -148 0" />
    </defs>
    <circle cx="105" cy="105" r="100" fill="rgba(16,21,28,.86)" stroke="url(#sealm)" strokeWidth="5" />
    <circle cx="105" cy="105" r="60" fill="none" stroke="url(#sealm)" strokeWidth="1.5" />
    {text ? <text fontFamily="IBM Plex Sans" fontSize="15" fontWeight="600" fill="#dfe2e6"><textPath href="#sealarc" textLength="452" lengthAdjust="spacing">{text}</textPath></text> : null}
    <path d="M 80 106 L 98 124 L 132 88" fill="none" stroke={C.warm} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Ruler: React.FC<{ at?: number; y?: number }> = ({ at = 0, y }) => {
  const { W, H, tall, t } = useL();
  const x0 = tall ? 70 : 160, w = W - 2 * x0, top = y ?? (tall ? H * 0.8 : 930);
  return (
    <div style={{ position: "absolute", left: x0, top, width: w, height: 60 }}>
      {Array.from({ length: 31 }, (_, d) => (
        <div key={d} style={{ position: "absolute", left: (w * d) / 30, top: 0, width: 2, height: d === 29 ? 46 : d % 7 === 0 ? 26 : 16, background: d === 29 ? C.warm : C.g7, transform: `scaleY(${pr(t, at + d * 0.02, 0.35)})`, transformOrigin: "top" }} />
      ))}
      <div style={{ position: "absolute", left: (w * 29) / 30 - 44, top: -40, fontFamily: FONT, fontSize: 22, color: C.warm, letterSpacing: 2, fontWeight: 500, opacity: pr(t, at + 0.7, 0.4) }}>PAYDAY</div>
    </div>
  );
};
export { AbsoluteFill, Img, staticFile };
