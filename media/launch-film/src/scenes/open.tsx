import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FONT, INK, PAPER, easeInOut, easeOut, prog } from "../theme";
import { Figure, Grid, KWords, Vignette, camAt, clamp01, mix, sp, toScreen } from "../lib/fx";
import { gLine, gLineEnd, gStart, useCx, useTone } from "../lib/scene";
import { HOME_HERO, HOME_HERO_SIZE, chain2Cam } from "../lib/cam2";

/* ------------------------------------------------------------------ */
/* Film-level dark field: bg, grid plane (parallax), vignette. Behind the scenes S01..S04. */
export const DarkBG: React.FC = () => {
  const g = useCurrentFrame();
  const s05 = gStart("S05");
  const fade = 1 - prog(g, s05 + 4, 18, easeInOut);
  return (
    <AbsoluteFill style={{ background: INK.bg, opacity: g > s05 + 40 ? 0 : 1 }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.9 * fade }}>
        <Grid color="rgba(242,240,234,0.07)" x={-g * 0.35} y={-g * 0.12} step={120} />
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: 0.5 * fade }}>
        <Grid color="rgba(242,240,234,0.06)" x={-g * 0.9} y={-g * 0.3} step={360} blur={1.5} />
      </div>
      <Vignette strength={0.6} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* The hero figure: one element from the dark opener into the Home hero. Film-level, driven by the global frame. */
const K_W = 6.45; // measured width of the figure in em (see calibration still)
const gS = (id: string) => gStart(id);

export function heroState(g: number) {
  const s02 = gS("S02"), s04 = gS("S04"), s05 = gS("S05"), s06 = gS("S06");
  const tl = gLineEnd("S04", 0) + 6; // lock moment
  const drawStart = 46;
  // stroke draw, digit by digit (933,730)
  const draw = (i: number) => (i >= 7 ? 0 : prog(g, drawStart + i * 11, 46, easeInOut));
  const fillDigit = (i: number) => (i >= 7 ? 0 : prog(g, tl + i * 3.2, 16, easeOut));
  const decStart = tl + 7 * 3.2 + 14;
  const fill = (i: number) => (i < 7 ? fillDigit(i) : prog(g, decStart + (i - 7) * 7, 24, easeOut));

  // pose
  const ghostBlur = mix(2.5, 11, prog(g, s02 - 14, 40, easeInOut));
  const focus = prog(g, s04 + 4, 48, easeInOut);
  const blur = mix(ghostBlur, 0, focus);
  const opGhost = mix(0.95, 0.2, prog(g, s02 - 10, 36, easeInOut));
  const op = mix(opGhost, 1, focus);
  const gx = 960 - g * 0.05;
  let cx = mix(gx, 960, focus), cy = mix(790, 450, focus), size = mix(250, 268, focus) * (1 + Math.max(0, g - s04) * 0.00012);
  let color: "diff" | "ink" = "diff";

  // S04 -> S05: shrink to a footnote under the wordmark
  const dn = prog(g, s05 - 4, 44, easeInOut);
  const smallY = 980;
  cx = mix(cx, 960, dn); cy = mix(cy, smallY, dn); size = mix(size, 46, dn);

  // S05 -> S06: fly to its place on Home, pinned to the Home plane under the chain camera
  const fly = prog(g, s06 + 2, 30, easeInOut);
  const cam = chain2Cam(Math.max(0, g - s06));
  const tl2 = toScreen(cam, HOME_HERO.x, HOME_HERO.y);
  const hsize = HOME_HERO_SIZE * cam.s;
  const homeCx = tl2.x + (K_W * hsize) / 2, homeCy = tl2.y + hsize * 0.5;
  if (g >= s06) {
    cx = mix(cx, homeCx, fly); cy = mix(cy, homeCy, fly); size = mix(size, hsize, fly);
    if (fly >= 1) { cx = homeCx; cy = homeCy; size = hsize; }
  }
  if (g >= s06 - 6) color = "ink";
  const aed = Math.max(prog(g, drawStart - 4, 24), fill(0));
  return { draw, fill, blur, op: g >= s05 ? 1 : op, cx, cy, size, color, lock: tl, aed };
}

export const Hero: React.FC<{ layer: "back" | "front" }> = ({ layer }) => {
  const g = useCurrentFrame();
  const s05 = gS("S05"), s07 = gS("S07");
  if (layer === "back" && g >= s05 - 8) return null;
  if (layer === "front" && (g < s05 - 8 || g > s07 + 50)) return null;
  const h = heroState(g);
  const diff = h.color === "diff";
  const col = diff ? "#ffffff" : PAPER.ink;
  const dec = diff ? "rgba(255,255,255,0.62)" : PAPER.ink3;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: diff && layer === "front" ? "difference" : undefined }}>
      <div style={{ position: "absolute", left: h.cx, top: h.cy, transform: "translate(-50%,-50%)", opacity: h.op, filter: h.blur > 0.2 ? `blur(${h.blur}px)` : undefined }}>
        <Figure size={h.size} draw={h.draw} fill={h.fill} color={col} decColor={dec} aedColor={diff ? "rgba(255,255,255,0.7)" : PAPER.ink2} aed={h.aed} stroke={Math.max(1.2, h.size * 0.006)} />
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
const Fill: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg }) => (
  <div style={{ position: "absolute", inset: 0, background: bg, fontFamily: FONT, overflow: "hidden" }}>{children}</div>
);

const LIGHT = INK.ink, GREY = INK.ink2, DIM = INK.ink3;

/** S01: a month as a ruler. 31 ticks on a hairline, the 28th marked. The figure starts to draw itself behind. No voice. */
export const S01: React.FC = () => {
  const c = useCx();
  const f = c.f;
  const W = 1500, x0 = 960 - W / 2, y = 380;
  const t = prog(f, 12, 60, easeOut);
  const label = prog(f, 66, 22, easeOut);
  return (
    <Fill>
      <div style={{ position: "absolute", left: x0, top: y, width: W, height: 1, background: "rgba(242,240,234,0.9)", transformOrigin: "50% 0", transform: `scaleX(${t})` }} />
      {Array.from({ length: 31 }, (_, i) => {
        const d = i + 1, hit = d === 28;
        const tt = prog(f, 20 + i * 1.5, 14, easeOut) * t;
        const h = hit ? 44 : d % 7 === 0 ? 20 : 12;
        return <div key={i} style={{ position: "absolute", left: x0 + (i * W) / 30, top: y - h * tt * (hit ? 0.5 : 0.35), width: hit ? 2 : 1, height: h * tt, background: hit ? INK.warning : "rgba(242,240,234,0.55)" }} />;
      })}
      <div style={{ position: "absolute", left: x0, top: y + 30, fontSize: 24, letterSpacing: "0.02em", color: GREY, opacity: label, transform: `translateY(${(1 - label) * 8}px)` }}>Month end.</div>
      <div style={{ position: "absolute", left: x0 + (27 * W) / 30 - 120, top: y + 30, width: 240, textAlign: "center", fontSize: 24, color: LIGHT, opacity: label, fontFeatureSettings: '"tnum" 1', transform: `translateY(${(1 - label) * 8}px)` }}>28 October</div>
    </Fill>
  );
};

/** S02: the ritual, built on the voice. */
export const S02: React.FC = () => {
  const c = useCx();
  const f = c.f;
  const dim = prog(f, c.start(1) - 6, 26, easeInOut);
  const dx = -f * 0.1;
  return (
    <Fill>
      <div style={{ position: "absolute", left: 200 + dx, top: 250, width: 1420, opacity: 1 - dim * 0.62, filter: dim > 0.01 ? `blur(${dim * 2.5}px)` : undefined }}>
        <KWords words={c.words(0)} f={f} size={74} weight={300} color={GREY} track="-0.025em" lh={1.14} />
      </div>
      <div style={{ position: "absolute", left: 200 + dx * 1.6, top: 560, width: 200, height: 2, background: LIGHT, transformOrigin: "0 0", transform: `scaleX(${prog(f, c.start(1) - 4, 30, easeOut)})` }} />
      <div style={{ position: "absolute", left: 196 + dx * 1.6, top: 590 }}>
        <KWords words={c.words(1)} f={f} size={178} weight={400} color={LIGHT} track="-0.04em" lh={1} lead={6} blur={14} dur={26} />
      </div>
    </Fill>
  );
};

const SHEETS = [
  { t: "Hours", v: "148", from: [-900, -200], to: [330, 120], rot: -2.2, z: 1, far: 0 },
  { t: "Leave", v: "151", from: [900, -260], to: [1010, 90], rot: 1.8, z: 0.9, far: 1 },
  { t: "Salaries", v: "147", from: [-900, 300], to: [300, 650], rot: 1.4, z: 0.92, far: 1 },
  { t: "Books", v: "148", from: [900, 360], to: [1000, 620], rot: -1.6, z: 1.03, far: 0 },
];

/** S03: four tools that disagree. Illustrative headcounts. Depth: two near sheets, two far and soft. */
export const S03: React.FC = () => {
  const c = useCx();
  const f = c.f;
  const tone = INK;
  const apart = prog(f, c.start(4) + 6, 70, easeInOut);
  const sym = sp(f, c.start(4) + 20, { damping: 18, stiffness: 120 });
  return (
    <Fill>
      {SHEETS.map((s, i) => {
        const a = sp(f, c.start(i) - 6, { damping: 24, stiffness: 90 });
        const x = mix(s.from[0], s.to[0], a) + (i % 2 ? 1 : -1) * 150 * apart;
        const y = mix(s.from[1], s.to[1], a) + (i < 2 ? -1 : 1) * 46 * apart;
        const par = Math.sin(f / 40 + i) * 6 * s.z;
        return (
          <div key={s.t} style={{ position: "absolute", left: x, top: y + par, width: 600, height: 340, boxSizing: "border-box", padding: 38, borderRadius: 8, background: tone.tone, border: `1px solid ${tone.line}`,
            opacity: clamp01(a * 1.6) * (s.far ? 0.8 : 1), transform: `scale(${s.z}) rotate(${s.rot * (a + apart)}deg)`, filter: s.far ? `blur(${1.4 + apart * 1.4}px)` : undefined, boxShadow: "0 40px 80px rgba(0,0,0,0.45)" }}>
            <div style={{ fontSize: 22, letterSpacing: "0.07em", textTransform: "uppercase", color: tone.ink3 }}>{s.t}</div>
            <div style={{ fontSize: 120, fontWeight: 300, marginTop: 6, color: tone.ink, fontFeatureSettings: '"tnum" 1', letterSpacing: "-0.03em", lineHeight: 1.05 }}>{s.v}</div>
            <div style={{ fontSize: 22, color: tone.ink3 }}>people counted</div>
            <div style={{ marginTop: 16 }}>{[0.82, 0.58, 0.7].map((b, k) => <div key={k} style={{ height: 3, width: `${b * 100}%`, background: tone.line, marginTop: 9 }} />)}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", fontSize: 330, fontWeight: 200, color: LIGHT, opacity: clamp01(sym * 1.4), transform: `scale(${0.82 + sym * 0.18})`, textShadow: "0 0 60px rgba(18,18,17,0.9)" }}>{"≠"}</div>
    </Fill>
  );
};

/** S04: the question. The figure (film-level Hero) resolves and locks; the question lands below it. */
export const S04: React.FC = () => {
  const c = useCx();
  const f = c.f;
  const s04 = gStart("S04");
  const lockF = heroState(s04 + f).lock - s04;
  const pulse = Math.max(0, 1 - Math.abs(f - lockF - 22) / 14);
  return (
    <Fill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", opacity: 1 - prog(f, c.end(1) + 60, 20) * 0 }}>
        <KWords words={c.words(1)} f={f} size={72} weight={300} color={GREY} align="center" track="-0.02em" lead={8} />
      </div>
      <div style={{ position: "absolute", left: 960 - 80, top: 760, width: 160, height: 2, background: LIGHT, transformOrigin: "50% 0", transform: `scaleX(${prog(f, c.end(1) + 14, 40, easeOut)})` }} />
      <div style={{ position: "absolute", left: 960 - 160, top: 455 + 80, width: 320, height: 2, background: LIGHT, opacity: pulse * 0.9, transform: `scaleX(${pulse})` }} />
    </Fill>
  );
};

/** S05: paper rises over the ink; wordmark, descriptor, one platform. The figure (Hero) sits under it as a footnote. */
export const S05: React.FC = () => {
  const c = useCx();
  const f = c.f;
  const tone = PAPER;
  const rise = prog(f, 0, 30, easeInOut);
  const m = sp(f, c.start(0) - 6, { damping: 20, stiffness: 110 });
  const letters = "MubinFlow".split("");
  const edge = (1 - rise) * 100;
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT, overflow: "hidden", clipPath: `inset(${edge}% 0 0 0)`, background: tone.bg }}>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - rise) * 120}px)` }}>
        <Grid color="rgba(21,20,15,0.06)" x={-f * 0.5} y={f * 0.2} step={120} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 210, display: "flex", justifyContent: "center", alignItems: "center", gap: 44 }}>
          <div style={{ width: 150, height: 150, borderRadius: 16, background: tone.ink, color: tone.onInk, display: "grid", placeItems: "center", fontSize: 98, fontWeight: 700, transform: `scale(${0.6 + m * 0.4}) rotate(${(1 - m) * -8}deg)`, opacity: clamp01(m * 2) }}>M</div>
          <div style={{ display: "flex", fontSize: 176, fontWeight: 500, letterSpacing: "-0.045em", color: tone.ink }}>
            {letters.map((l, i) => {
              const t = prog(f, c.start(0) + i * 2.4, 22, easeOut);
              return <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: 20, marginBottom: -20 }}><span style={{ display: "inline-block", transform: `translateY(${(1 - t) * 105}%)`, opacity: clamp01(t * 3), filter: t < 0.98 ? `blur(${(1 - t) * 10}px)` : undefined }}>{l}</span></span>;
            })}
          </div>
        </div>
        <div style={{ position: "absolute", left: 460, top: 520, width: 1000, height: 1, background: tone.ink, transformOrigin: "50% 0", transform: `scaleX(${prog(f, c.start(1) - 12, 40, easeOut)})` }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 560, display: "flex", justifyContent: "center" }}>
          <KWords words={[0, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => c.words(1)[i])} display={["HR,", "payroll", "and", "finance", "for", "companies", "in", "the", "UAE."]} f={f} size={52} weight={400} color={tone.ink2} align="center" track="-0.015em" />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 690, display: "flex", justifyContent: "center" }}>
          <KWords words={c.words(2)} f={f} size={104} weight={400} color={tone.ink} align="center" track="-0.04em" lead={6} blur={12} />
        </div>
      </div>
      {/* leading hairline of the rising paper */}
    </div>
  );
};
