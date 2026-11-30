import React from "react";
import { AbsoluteFill } from "remotion";
import { FONT, INK, PAPER, easeInOut, easeOut, prog } from "../theme";
import { Grid, KWords, Vignette, clamp01, mix, sp } from "../lib/fx";
import { useCx } from "../lib/scene";

const Mark: React.FC<{ size: number; ink: string; on: string }> = ({ size, ink, on }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.12, background: ink, color: on, display: "grid", placeItems: "center", fontSize: size * 0.63, fontWeight: 700 }}>M</div>
);

/** S16: the close, on ink. The month ruler of the opener returns along the foot; the 28th lights on the last word. */
export const S16: React.FC = () => {
  const c = useCx();
  const f = c.f;
  const T = INK;
  const wipe = prog(f, 0, 30, easeInOut);
  const m = sp(f, c.start(0) - 4, { damping: 22, stiffness: 120 });
  const mv = prog(f, c.start(1) - 14, 32, easeInOut);
  const w = c.words(1);
  const lastS = w[w.length - 1].s;
  const W = 1640, x0 = 140, y = 960;
  const lit = prog(f, lastS - 4, 16, easeOut);
  return (
    <AbsoluteFill style={{ clipPath: wipe < 1 ? `inset(0 ${(1 - wipe) * 100}% 0 0)` : undefined, background: T.bg, fontFamily: FONT, overflow: "hidden" }}>
      <Grid color="rgba(242,240,234,0.07)" x={-f * 0.35} y={-f * 0.1} step={120} />
      <Grid color="rgba(242,240,234,0.05)" x={-f * 0.9} y={-f * 0.3} step={360} blur={1.5} op={0.7} />
      <Vignette strength={0.6} />
      <div style={{ position: "absolute", left: mix(560, 140, mv), top: mix(460, 110, mv), transformOrigin: "0 0", transform: `scale(${mix(2.3, 1, mv)})`, display: "flex", alignItems: "center", gap: 20, opacity: clamp01(m * 1.5), fontSize: 44, fontWeight: 600, letterSpacing: "-0.03em", color: T.ink }}>
        <Mark size={58} ink={T.ink} on={T.onInk} />MubinFlow
      </div>
      <div style={{ position: "absolute", left: 140, top: 330, width: 1640 }}>
        <div style={{ width: 200, height: 2, background: T.ink, marginBottom: 34, transformOrigin: "0 0", transform: `scaleX(${prog(f, c.start(1) - 8, 34, easeOut)})` }} />
        <KWords words={w.slice(0, 4)} display={["Figures", "you", "can", "question,"]} f={f} size={134} weight={300} color={T.ink} track="-0.05em" lh={1.02} lead={6} blur={16} dur={24} />
        <KWords words={w.slice(4)} display={["and", "a", "trail", "you", "can", "check."]} f={f} size={134} weight={300} color={T.ink2} track="-0.05em" lh={1.02} lead={6} blur={16} dur={24} style={{ marginTop: 6 }} />
      </div>
      {/* month ruler, the opener's, at the foot */}
      <div style={{ position: "absolute", left: x0, top: y, width: W, height: 1, background: "rgba(242,240,234,0.5)", transformOrigin: "0 0", transform: `scaleX(${prog(f, c.end(0), 50, easeOut)})` }} />
      {Array.from({ length: 31 }, (_, i) => {
        const hit = i + 1 === 28;
        const tt = prog(f, c.end(0) + 10 + i * 1.2, 12, easeOut);
        const h = hit ? 14 + 40 * lit : i % 7 === 6 ? 18 : 10;
        return <div key={i} style={{ position: "absolute", left: x0 + (i * W) / 30, top: y - h * tt * 0.5, width: hit ? 2 : 1, height: h * tt, background: hit ? (lit > 0.5 ? T.warning : "rgba(242,240,234,0.6)") : "rgba(242,240,234,0.45)" }} />;
      })}
    </AbsoluteFill>
  );
};

/** S17: the end card. Wordmark only; the paper opens from the centre. */
export const S17: React.FC = () => {
  const c = useCx();
  const f = c.f;
  const T = PAPER;
  const open = prog(f, 0, 34, easeInOut);
  const m = sp(f, 16, { damping: 22, stiffness: 80 });
  const letters = "MubinFlow".split("");
  return (
    <AbsoluteFill style={{ background: T.bg, fontFamily: FONT, overflow: "hidden", clipPath: open < 1 ? `circle(${open * 1500}px at 50% 50%)` : undefined }}>
      <Grid color="rgba(21,20,15,0.06)" x={-f * 0.3} y={-f * 0.1} step={120} />
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 34, transform: `scale(${0.96 + 0.04 * Math.min(1, f / 150)})` }}>
        <div style={{ opacity: clamp01(m * 1.5), transform: `scale(${0.7 + m * 0.3})` }}><Mark size={128} ink={T.ink} on={T.onInk} /></div>
        <div style={{ display: "flex", fontSize: 150, fontWeight: 600, letterSpacing: "-0.045em", color: T.ink }}>
          {letters.map((l, i) => {
            const t = prog(f, 18 + i * 2.4, 24, easeOut);
            return <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: 18, marginBottom: -18 }}><span style={{ display: "inline-block", transform: `translateY(${(1 - t) * 105}%)`, opacity: clamp01(t * 3), filter: t < 0.98 ? `blur(${(1 - t) * 12}px)` : undefined }}>{l}</span></span>;
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
