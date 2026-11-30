import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, Card3D, Clip, FONT, Footage, Head, Line, NUMS, Ruler, SampleTag, Seal, Seq3D, Stage, cropStyle, mix, pr, useL } from "./parts";

/* Designed-motion and product-proof beats of the main film. `w` = seconds (from the beat's start) of spoken words. */

/** 03: the line is born on the last footage frame; the picture falls to ink. */
export const LineBorn: React.FC<{ clip: Clip; len: number }> = ({ clip, len }) => {
  const { W, H, t } = useL();
  const y = H * 0.55;
  return (
    <AbsoluteFill>
      <Footage clips={[{ ...clip, tin: clip.tout - 0.05, tout: clip.tout + len }]} dim={pr(t, 0.6, 2.2, "io")} />
      <AbsoluteFill style={{ backgroundColor: C.ink, opacity: pr(t, 2.2, 1.6, "io") }} />
      <Line d={`M -40 ${y} L ${W + 40} ${y}`} draw={pr(t, 0.3, len - 0.9, "io")} head />
    </AbsoluteFill>
  );
};

/** 04: the line splits into threads; a word rides each. */
export const Threads: React.FC<{ words: string[]; w: number[]; len: number }> = ({ words, w, len }) => {
  const { W, H, tall, t } = useL();
  const n = words.length, y0 = H * 0.55;
  const ys = words.map((_, i) => (tall ? H * 0.2 + (i * H * 0.52) / (n - 1) : 190 + (i * 640) / (n - 1)));
  const drift = pr(t, 0, len, "io");
  const x1 = tall ? W * 0.2 : 420, x2 = tall ? W * 0.62 : 1040;
  return (
    <Stage light={0.7}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {ys.map((yy, i) => {
          const sp = pr(t, 0.0, 1.4, "io") * (1 + 0.06 * drift);
          const y = y0 + (yy - y0) * sp;
          const far = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2);
          return <path key={i} d={`M -40 ${y0} L ${x1} ${y0} C ${mix(x1, x2, 0.45)} ${y0}, ${mix(x1, x2, 0.55)} ${y}, ${x2} ${y} L ${W + 40} ${y}`} fill="none" stroke={C.paper} strokeWidth={2.5} strokeLinecap="round" opacity={0.75 - 0.3 * far} style={{ filter: `blur(${far * 1.2}px)` }} />;
        })}
      </svg>
      {words.map((wd, i) => {
        const p = pr(t, w[i] ?? 1 + i * 0.6, 0.45, "soft");
        const y = y0 + (ys[i] - y0) * (1 + 0.06 * drift);
        const size = tall ? 96 : 104;
        return <div key={wd} style={{ position: "absolute", left: tall ? W * 0.36 : x2 - 290 + i * 60, top: y - size * 1.42, fontFamily: FONT, fontSize: size, fontWeight: 500, letterSpacing: -2.5, color: C.paper, opacity: p, transform: `translateY(${(1 - p) * 26}px)`, filter: `blur(${(1 - p) * 8}px)` }}>{wd}</div>;
      })}
      <Ruler at={0.4} />
    </Stage>
  );
};

/** 06: the question. `w` = start of "why". Cuts to black half a second before the end. */
export const Question: React.FC<{ w: number; len: number; text?: string; mark?: string }> = ({ w, len, text = "Why is it this number?", mark = "this" }) => {
  const { W, H, tall, t } = useL();
  const words = text.split(" ");
  const size = (tall ? 118 : 124) * (text.length > 26 ? 0.82 : 1);
  const black = t > len - 0.5;
  return (
    <Stage light={0.6}>
      <div style={{ position: "absolute", left: tall ? 70 : 0, right: tall ? 70 : 0, top: tall ? H * 0.4 : 440, textAlign: "center", fontFamily: FONT, fontSize: size, fontWeight: 500, letterSpacing: -3.4, lineHeight: 1.12, color: C.paper }}>
        {words.map((x, i) => {
          const p = pr(t, w + i * (words.length > 5 ? 0.14 : 0.2), 0.5, "soft");
          return (
            <span key={i} style={{ display: "inline-block", whiteSpace: "pre", position: "relative", opacity: p, transform: `translateY(${(1 - p) * 30}px)`, filter: `blur(${(1 - p) * 8}px)` }}>
              {x + (i < words.length - 1 ? " " : "")}
              {x.replace(/[?.,]/g, "") === mark ? <span style={{ position: "absolute", left: 0, bottom: -6, height: 5, width: `${pr(t, w + 1.3, 0.6, "io") * 82}%`, background: C.warm, borderRadius: 3 }} /> : null}
            </span>
          );
        })}
      </div>
      <Ruler at={0} />
      {black ? <AbsoluteFill style={{ backgroundColor: "#06080b" }} /> : null}
    </Stage>
  );
};

export const Wordmark: React.FC<{ end?: boolean; len: number; group?: string }> = ({ end = false, len, group }) => {
  const { W, H, tall, t } = useL();
  const w = tall ? 760 : 800, cy = end ? H * 0.42 : H * 0.5, p = pr(t, 0.1, 0.7, "soft");
  const ly = cy + w * 0.09;
  const d = `M -40 ${ly - 66} C ${W * 0.13} ${ly - 36}, ${W * 0.2} ${ly}, ${W / 2 - w / 2} ${ly} L ${W / 2 + w / 2} ${ly} C ${W * 0.8} ${ly}, ${W * 0.87} ${ly - 36}, ${W + 40} ${ly - 66}`;
  return (
    <Stage>
      <Line d={d} draw={pr(t, 0, 1.1, "io")} o={0.6} w={2} />
      <div style={{ position: "absolute", left: W / 2 - 80, top: ly - 1.5, width: 160 * pr(t, 0.7, 0.6, "io"), height: 3, background: C.warm }} />
      <Img src={staticFile("brand/mubinflow-wordmark-paper.svg")} style={{ position: "absolute", left: W / 2 - w / 2, top: cy - w * 0.085 + (1 - p) * 16, width: w, opacity: p, filter: `blur(${(1 - p) * 8}px)` }} />
      {end ? (
        <>
          <div style={{ position: "absolute", left: 60, right: 60, top: ly + 54, textAlign: "center", fontFamily: FONT, fontSize: tall ? 44 : 46, color: C.paper, letterSpacing: -0.5, lineHeight: 1.25, opacity: pr(t, 0.9, 0.7) }}>Everything in its place.{tall ? <br /> : " "}Everything in flow.</div>
          <div style={{ position: "absolute", left: 60, right: 60, top: ly + (tall ? 190 : 134), textAlign: "center", fontFamily: FONT, fontSize: tall ? 30 : 28, color: C.g5, opacity: pr(t, 1.6, 0.7) }}>HR, payroll and finance, designed for UAE businesses.</div>
          <div style={{ position: "absolute", left: 60, right: 60, top: ly + (tall ? 300 : 230), textAlign: "center", fontFamily: FONT, fontSize: tall ? 40 : 36, fontWeight: 500, color: C.paper, opacity: pr(t, 2.4, 0.7), transform: `translateY(${(1 - pr(t, 2.4, 0.7, "soft")) * 14}px)` }}>Book a meeting with us.</div>
          {group ? <div style={{ position: "absolute", left: 60, right: 60, top: cy - w * 0.085 - (tall ? 150 : 120), textAlign: "center", fontFamily: FONT, fontSize: tall ? 40 : 36, letterSpacing: 4, textTransform: "uppercase", color: C.warm, fontWeight: 500, opacity: pr(t, 0.5, 0.6) }}>{group}</div> : null}
        </>
      ) : null}
      <AbsoluteFill style={{ backgroundColor: "#06080b", opacity: end ? pr(t, len - 1.2, 1.1, "io") : 0 }} />
    </Stage>
  );
};

/** 13: one travelling move through five lit moments. */
export const Stations: React.FC<{ len: number; words?: string[]; kicker?: string; seals?: number }> = ({ len, words, kicker = "ONE VISA · ONE TRAIL", seals = 2 }) => {
  const { W, H, tall, t } = useL();
  const S = words ?? ["Expires soon", "Sent", "Agreed", "Paid", "Invoice"];
  const gap = tall ? 760 : 980, size = tall ? 104 : 132, cy = H * 0.46;
  const pos = pr(t, 0.3, len - 1.1, "io") * (S.length - 1);
  return (
    <Stage>
      <div style={{ position: "absolute", left: 0, top: cy + size * 0.95, width: W, height: 2.5, background: C.paper, opacity: 0.7 }} />
      {S.map((s, i) => {
        const dx = (i - pos) * gap, near = Math.max(0, 1 - Math.abs(i - pos));
        const x = W / 2 + dx;
        return (
          <React.Fragment key={s}>
            <div style={{ position: "absolute", left: x - 500, width: 1000, top: cy - size * 0.6, textAlign: "center", fontFamily: FONT, fontSize: size, fontWeight: 500, letterSpacing: -3.2, color: C.paper, opacity: 0.16 + 0.84 * near, transform: `scale(${0.82 + 0.18 * near})`, filter: `blur(${(1 - near) * 7}px)` }}>{s}</div>
            <div style={{ position: "absolute", left: x - 7, top: cy + size * 0.95 - 6, width: 14, height: 14, borderRadius: 7, background: i <= pos + 0.05 ? C.paper : C.g7 }} />
            {i === seals ? [0, 1].map((k) => {
              const sp = pr(pos, seals - 0.18 + k * 0.14, 0.16, "back");
              return <div key={k} style={{ position: "absolute", left: x - 70 + k * 78, top: cy + size * 1.25, transform: `scale(${sp}) rotate(${-8 + k * 14}deg)`, opacity: sp > 0 ? 1 : 0 }}><Seal size={tall ? 70 : 64} text="" /></div>;
            }) : null}
          </React.Fragment>
        );
      })}
      <div style={{ position: "absolute", left: W / 2 - 9, top: cy + size * 0.95 - 8, width: 18, height: 18, borderRadius: 9, background: C.warm }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: tall ? H * 0.2 : 150, textAlign: "center", fontFamily: FONT, fontSize: tall ? 28 : 24, letterSpacing: 3.2, color: C.g5, fontWeight: 500, opacity: pr(t, 0.2, 0.5) }}>{kicker}</div>
    </Stage>
  );
};

/** 16: the pay figure rolls into place. */
export const Figure: React.FC<{ len: number; value?: string; cents?: string; kicker?: string; caption?: string; ruler?: boolean }> = ({ len, value = "933,730", cents = ".94", kicker = "October · payday in three days", caption = "What thirty-one people are owed this month.", ruler = true }) => {
  const { W, H, tall, t } = useL();
  const size = tall ? 176 : 292, lh = size * 1.0;
  const chars = value.split("");
  let di = 0;
  return (
    <Stage>
      <Img src={staticFile("3d/a/a_0061.png")} style={{ position: "absolute", inset: -80, width: W + 160, height: H + 160, objectFit: "cover", filter: "blur(16px) brightness(0.5)", opacity: 0.7 * pr(t, 0, 0.6), transform: `scale(${1.1 + 0.04 * pr(t, 0, len, "io")})` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: tall ? H * 0.3 : 232, textAlign: "center", fontFamily: FONT, fontSize: tall ? 28 : 24, letterSpacing: 3.2, textTransform: "uppercase", color: C.g5, fontWeight: 500, opacity: pr(t, 0.1, 0.5) }}>{kicker}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: tall ? H * 0.36 : 330, display: "flex", justifyContent: "center", alignItems: "flex-start", fontFamily: FONT, fontFeatureSettings: NUMS, color: C.paper, height: lh, overflow: "hidden" }}>
        <span style={{ fontSize: size * 0.22, letterSpacing: 2, color: C.g5, fontWeight: 500, marginTop: size * 0.13, marginRight: size * 0.09, opacity: pr(t, 0.2, 0.4) }}>AED</span>
        {chars.map((ch, i) => {
          if (ch === ",") return <span key={i} style={{ fontSize: size, lineHeight: `${lh}px`, letterSpacing: -size * 0.03, opacity: pr(t, 0.9, 0.4) }}>,</span>;
          const d = Number(ch), k = di++;
          const p = pr(t, 0.25 + k * 0.16, 1.5, "soft");
          const idx = mix(d + 10 - 7 - k, d + 10, p);
          return (
            <span key={i} style={{ display: "inline-block", height: lh, overflow: "hidden", fontSize: size, lineHeight: `${lh}px`, letterSpacing: -size * 0.03, opacity: pr(t, 0.2 + k * 0.16, 0.25) }}>
              <span style={{ display: "block", transform: `translateY(${-idx * lh}px)`, filter: `blur(${(1 - p) * 5}px)` }}>
                {Array.from({ length: 21 }, (_, q) => <span key={q} style={{ display: "block", height: lh }}>{q % 10}</span>)}
              </span>
            </span>
          );
        })}
        <span style={{ fontSize: size * 0.41, lineHeight: 1, color: C.g5, marginLeft: size * 0.03, marginTop: size * 0.47, opacity: pr(t, 1.9, 0.4) }}>{cents}</span>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: tall ? H * 0.36 + lh + 50 : 690, textAlign: "center", fontFamily: FONT, fontSize: tall ? 36 : 34, color: C.g3, opacity: pr(t, 2.3, 0.6) }}>{caption}</div>
      <Line d={`M -40 ${tall ? H * 0.66 : 812} L ${W + 40} ${tall ? H * 0.66 : 812}`} draw={pr(t, 0.2, 2.4, "io")} head />
      {ruler ? <Ruler at={0.3} /> : null}
      <SampleTag />
    </Stage>
  );
};

/** 18: the gap in the line closes and the line runs clean to payday. */
export const GapCloses: React.FC<{ len: number }> = ({ len }) => {
  const { W, H, tall, t } = useL();
  const y = H * 0.5, g = mix(tall ? 150 : 240, 0, pr(t, 0.3, 0.9, "io"));
  const hit = pr(t, 1.2, 0.7);
  const run = pr(t, 1.25, len - 1.6, "io");
  const xr = mix(W / 2, tall ? 70 + ((W - 140) * 29) / 30 : 160 + (1600 * 29) / 30, run);
  return (
    <Stage>
      <div style={{ position: "absolute", left: 0, top: y, width: W / 2 - g, height: 2.5, background: C.paper, opacity: 0.85 }} />
      <div style={{ position: "absolute", left: W / 2 + g, top: y, width: W / 2 - g, height: 2.5, background: C.paper, opacity: 0.85 }} />
      {[-1, 1].map((sgn) => <div key={sgn} style={{ position: "absolute", left: W / 2 + sgn * g - 6, top: y - 5, width: 12, height: 12, borderRadius: 6, background: C.paper, opacity: g > 2 ? 1 : 0 }} />)}
      <div style={{ position: "absolute", left: W / 2 - 200, top: y - 200, width: 400, height: 400, borderRadius: 200, border: `2px solid ${C.warm}`, transform: `scale(${0.1 + hit * 1.1})`, opacity: t > 1.2 ? (1 - hit) * 0.9 : 0 }} />
      <div style={{ position: "absolute", left: xr - 8, top: y - 7, width: 16, height: 16, borderRadius: 8, background: C.warm, opacity: t > 1.2 ? 1 : 0 }} />
      <Ruler at={0} y={tall ? H * 0.5 + 6 : y + 6} />
      <div style={{ position: "absolute", left: 0, right: 0, top: y - (tall ? 240 : 210), textAlign: "center", fontFamily: FONT, fontSize: tall ? 78 : 84, fontWeight: 500, letterSpacing: -2.1, color: C.paper, opacity: pr(t, 1.3, 0.5), transform: `translateY(${(1 - pr(t, 1.3, 0.5, "soft")) * 20}px)` }}>Caught before payday.</div>
    </Stage>
  );
};

/** 22: the salary file travels the line and leaves; the condition is written under it. */
export const FileTravels: React.FC<{ len: number; w: number }> = ({ len, w }) => {
  const { W, H, tall, t } = useL();
  const y = H * 0.46, n = 31, sp = tall ? 26 : 34;
  const head = mix(-n * sp - 80, W + 120, pr(t, 0.2, len - 0.4, "io"));
  return (
    <Stage>
      <div style={{ position: "absolute", left: 0, top: y, width: W, height: 2.5, background: C.paper, opacity: 0.55 }} />
      {Array.from({ length: n }, (_, i) => {
        const x = head + i * sp, wob = Math.sin(t * 3 + i * 0.5) * 5;
        return <div key={i} style={{ position: "absolute", left: x - 6, top: y - 5 + wob, width: 12, height: 12, borderRadius: 6, background: i === n - 1 ? C.warm : C.paper, boxShadow: "0 0 18px rgba(244,246,248,0.55)", opacity: 0.95 }} />;
      })}
      <div style={{ position: "absolute", left: 0, right: 0, top: y - (tall ? 250 : 230), textAlign: "center", fontFamily: FONT, fontSize: tall ? 28 : 24, letterSpacing: 3.2, color: C.g5, fontWeight: 500, opacity: pr(t, 0.2, 0.5) }}>THE SALARY FILE · 31 PEOPLE</div>
      <div style={{ position: "absolute", left: 60, right: 60, top: y + (tall ? 110 : 96), textAlign: "center", fontFamily: FONT, fontSize: tall ? 60 : 64, fontWeight: 500, letterSpacing: -1.6, lineHeight: 1.15, color: C.paper, opacity: pr(t, w, 0.6), transform: `translateY(${(1 - pr(t, w, 0.6, "soft")) * 20}px)` }}>Where your bank’s channel{tall ? <br /> : " "}is connected.</div>
      <SampleTag />
    </Stage>
  );
};

/** 25: one figure comes apart into its working and reassembles. */
export const Breakdown: React.FC<{ len: number }> = ({ len }) => {
  const { W, H, tall, t } = useL();
  const open = pr(t, 1.3, 0.9, "io") * (1 - pr(t, len - 2.0, 0.9, "io"));
  const big = tall ? 150 : 210;
  const rows: [string, string, string][] = [
    ["First 5 years", "21 days × 5 × AED 400.00", "42,000.00"],
    ["After 5 years", "30 days × 2 × AED 400.00", "24,000.00"],
  ];
  const cy = H * 0.47;
  return (
    <Stage>
      <div style={{ position: "absolute", left: 0, right: 0, top: tall ? H * 0.2 : 170, textAlign: "center", fontFamily: FONT, fontSize: tall ? 28 : 24, letterSpacing: 3.2, color: C.g5, fontWeight: 500, opacity: pr(t, 0.1, 0.5) }}>END-OF-SERVICE GRATUITY · 7 YEARS</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: cy - big * 0.6, perspective: 1800 }}>
        <div style={{ textAlign: "center", fontFamily: FONT, fontFeatureSettings: NUMS, fontSize: big, fontWeight: 400, letterSpacing: -big * 0.035, color: C.paper, opacity: pr(t, 0.1, 0.5) * (1 - 0.82 * open), transform: `translateZ(${-open * 420}px) translateY(${-open * (tall ? 250 : 190)}px)`, filter: `blur(${open * 6}px)` }}>
          <span style={{ fontSize: big * 0.24, color: C.g5, marginRight: big * 0.08, letterSpacing: 2, fontWeight: 500, verticalAlign: "top", position: "relative", top: big * 0.18 }}>AED</span>66,000<span style={{ fontSize: big * 0.42, color: C.g5 }}>.00</span>
        </div>
      </div>
      {rows.map((r, i) => {
        const p = pr(t, 1.6 + i * 0.35, 0.6, "soft") * (1 - pr(t, len - 2.1 + i * 0.1, 0.5));
        const y = cy - (tall ? 60 : 40) + i * (tall ? 250 : 150);
        return (
          <div key={i} style={{ position: "absolute", left: tall ? 70 : W / 2 - 720, width: tall ? W - 140 : 1440, top: y + (1 - p) * 30, opacity: p, filter: `blur(${(1 - p) * 6}px)`, fontFamily: FONT, fontFeatureSettings: NUMS, display: tall ? "block" : "flex", alignItems: "baseline", justifyContent: "space-between", borderTop: `1px solid ${C.hair}`, paddingTop: 22 }}>
            <div style={{ fontSize: tall ? 34 : 34, color: C.g5, width: tall ? undefined : 300 }}>{r[0]}</div>
            <div style={{ fontSize: tall ? 50 : 54, color: C.paper, letterSpacing: -1 }}>{r[1]}</div>
            <div style={{ fontSize: tall ? 64 : 72, color: C.paper, fontWeight: 500, letterSpacing: -2, textAlign: "right" }}><span style={{ fontSize: "0.34em", color: C.g5, marginRight: 12, letterSpacing: 1 }}>AED</span>{r[2]}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 60, right: 60, top: tall ? H * 0.8 : 860, textAlign: "center", fontFamily: FONT, fontSize: tall ? 32 : 30, color: C.g3, opacity: pr(t, 2.6, 0.5) * (1 - pr(t, len - 2.1, 0.5)) }}>Daily basic wage: AED 12,000.00 ÷ 30 = AED 400.00</div>
      <SampleTag />
    </Stage>
  );
};

/** 28: pay drops into the books; bank lines meet their matches; one is left for a person. */
export const Books: React.FC<{ len: number }> = ({ len }) => {
  const { W, H, tall, t } = useL();
  const rows = 5, cw = tall ? 380 : 560, gapx = tall ? 150 : 260, x0 = W / 2 - gapx / 2 - cw, x1 = W / 2 + gapx / 2, y0 = tall ? H * 0.36 : 330, rh = tall ? 96 : 84;
  return (
    <Stage>
      <Head lines={["Your books follow."]} y={tall ? H * 0.16 : 120} />
      {["From the bank", "In your books"].map((s, k) => <div key={s} style={{ position: "absolute", left: k ? x1 : x0, top: y0 - 54, fontFamily: FONT, fontSize: tall ? 26 : 24, letterSpacing: 2.6, textTransform: "uppercase", color: C.g5, fontWeight: 500, opacity: pr(t, 0.3, 0.5) }}>{s}</div>)}
      {Array.from({ length: rows }, (_, i) => {
        const pin = pr(t, 0.4 + i * 0.1, 0.5, "soft"), tm = 1.6 + i * 0.4, m = i < 4 ? pr(t, tm, 0.3, "io") : 0, last = i === 4;
        const y = y0 + i * rh;
        const bar = (x: number, wd: number, k: number) => <div style={{ position: "absolute", left: x, top: y + (1 - pin) * 20, width: wd, height: rh - 26, borderRadius: 12, background: k === 0 || !last ? "rgba(244,246,248,0.94)" : "transparent", border: last && k ? `2px dashed ${C.warm}` : "none", opacity: pin, boxShadow: "0 20px 50px rgba(0,0,0,0.45)" }}><div style={{ position: "absolute", left: 22, top: (rh - 26) / 2 - 5, width: wd * (0.3 + 0.12 * ((i * 7 + k * 3) % 4)), height: 10, borderRadius: 5, background: last && k ? "transparent" : "#c9ccd1" }} /><div style={{ position: "absolute", right: 22, top: (rh - 26) / 2 - 5, width: wd * 0.16, height: 10, borderRadius: 5, background: last && k ? "transparent" : C.ink, opacity: 0.8 }} /></div>;
        return (
          <React.Fragment key={i}>
            {bar(x0, cw, 0)}{bar(x1, cw, 1)}
            <div style={{ position: "absolute", left: x0 + cw + 10, top: y + (rh - 26) / 2 - 1, width: (gapx - 20) * (last ? pr(t, 3.3, 0.4) : m), height: 2.5, background: last ? "transparent" : C.paper, borderTop: last ? `2.5px dashed ${C.warm}` : "none" }} />
            {!last ? <div style={{ position: "absolute", left: W / 2 - 8, top: y + (rh - 26) / 2 - 8, width: 16, height: 16, borderRadius: 8, background: C.paper, transform: `scale(${pr(t, tm + 0.2, 0.25, "back")})` }} /> : null}
            {last ? <div style={{ position: "absolute", left: x1 + 24, top: y + (rh - 26) / 2 - (tall ? 17 : 15), fontFamily: FONT, fontSize: tall ? 26 : 24, color: C.warm, opacity: pr(t, 3.5, 0.4) }}>Left for you to decide</div> : null}
          </React.Fragment>
        );
      })}
    </Stage>
  );
};

export const Chain: React.FC<{ len: number; frames: number }> = ({ len, frames }) => {
  const { H, tall, t } = useL();
  return (
    <Seq3D file="c.mp4" frames={frames} len={len} zoom={1.04} tallZoom={1.45}>
      <div style={{ position: "absolute", left: 0, right: 0, top: tall ? H * 0.9 : 900, display: "flex", justifyContent: "center", alignItems: "center", gap: 16, fontFamily: FONT, fontSize: tall ? 56 : 52, fontWeight: 500, color: C.paper, opacity: pr(t, len - 2.2, 0.5), transform: `translateY(${(1 - pr(t, len - 2.2, 0.5, "soft")) * 16}px)` }}>
        <span style={{ width: 16, height: 16, borderRadius: 8, background: "#7fbf9c" }} />Chain checked
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: tall ? H * 0.2 : 130, textAlign: "center", fontFamily: FONT, fontSize: tall ? 78 : 84, fontWeight: 500, letterSpacing: -2.1, color: C.paper, opacity: pr(t, 0.3, 0.6) }}>Every change leaves a trail.</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: tall ? H * 0.74 : 735, display: "flex", flexDirection: "column", alignItems: "center", gap: tall ? 16 : 10, fontFamily: FONT, fontSize: tall ? 34 : 30, color: C.paper }}>
        {[["Bank account corrected", "HR officer"], ["Pay run signed off", "General manager"], ["Salary file released", "Finance manager"]].map(([what, who], i) => (
          <div key={what} style={{ opacity: pr(t, 0.9 + i * 0.55, 0.4) * 0.92, display: "flex", gap: 18 }}><span style={{ opacity: 0.55, fontVariantNumeric: "tabular-nums" }}>27 Oct 2026</span><span>{what}</span><span style={{ opacity: 0.55 }}>{who}</span></div>
        ))}
      </div>
      <SampleTag />
    </Seq3D>
  );
};

/** 31: the employee's phone. */
export const Phone: React.FC<{ len: number }> = ({ len }) => {
  const { W, H, tall, t } = useL();
  const pw = tall ? 520 : 400, ph = pw * (780 / 390) * 0.98, ent = pr(t, 0.05, 0.9, "soft"), d = pr(t, 0, len, "io");
  const cx = tall ? W / 2 : W * 0.66, cy = tall ? H * 0.57 : H * 0.52;
  return (
    <Stage>
      <Head kicker="On the employee’s phone" lines={tall ? ["The same promise,", "in their hand."] : ["The same promise,", "in their hand."]} y={tall ? H * 0.1 : 380} />
      <div style={{ position: "absolute", inset: 0, perspective: 2000 }}>
        <div style={{ position: "absolute", left: cx - pw / 2, top: cy - ph / 2, width: pw, height: ph, borderRadius: 54, background: "#0b0f14", border: "2px solid #3a424e", boxShadow: "0 60px 140px rgba(0,0,0,0.7), inset 0 0 0 6px #151b24", transform: `rotateY(${mix(-34, -14, ent) + d * 5}deg) rotateX(${mix(12, 5, ent)}deg) scale(${mix(0.8, 1, ent)})`, opacity: pr(t, 0, 0.3) }}>
          <div style={{ position: "absolute", left: 12, top: 12, right: 12, bottom: 12, borderRadius: 44, overflow: "hidden", backgroundColor: C.paper, ...cropStyle("phone-home", [0, 0, 390, 780], pw - 24, 390) }} />
        </div>
      </div>
      <SampleTag />
    </Stage>
  );
};
/** A closing statement: large type, the line drawing under it. */
export const Statement: React.FC<{ lines: string[]; len: number }> = ({ lines, len }) => {
  const { W, H, tall, t } = useL();
  const size = tall ? 92 : 104, top = H * 0.5 - (lines.length * size * 1.12) / 2 - 30;
  return (
    <Stage>
      {lines.map((ln, i) => { const p = pr(t, 0.25 + i * 0.22, 0.6, "soft"); return <div key={i} style={{ position: "absolute", left: 60, right: 60, top: top + i * size * 1.12, textAlign: "center", fontFamily: FONT, fontSize: size, fontWeight: 500, letterSpacing: -2.6, color: C.paper, opacity: p, transform: `translateY(${(1 - p) * 28}px)`, filter: `blur(${(1 - p) * 8}px)` }}>{ln}</div>; })}
      <Line d={`M -40 ${top + lines.length * size * 1.12 + 70} L ${W + 40} ${top + lines.length * size * 1.12 + 70}`} draw={pr(t, 0.2, len - 0.8, "io")} head />
    </Stage>
  );
};
export { Card3D, Footage, Seq3D, Seal };
