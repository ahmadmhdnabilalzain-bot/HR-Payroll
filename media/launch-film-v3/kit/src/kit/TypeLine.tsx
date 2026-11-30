import React from "react";
import { C, FONT } from "./theme";
import { EaseSpec, ms, prog, useKitFrame, useKitSize } from "./time";

/**
 * Text motion. One component, seven reveal modes, all parameters measured or derived from the
 * reference study (see study/TYPE-MOTION.md).
 *
 * Markup in `text`:   *bold key word*     _underlined word_     \n  line break
 * A word can carry both: *_payoff_*.
 */
export type RevealMode =
  | "rise" //   per-word mask reveal: word slides up out of a clipped line box (editorial, premium)
  | "fade" //   per-word opacity ramp in place (Oracle: layout fixed, words appear in reading order)
  | "append" // same as fade but tighter: 3-4 frame ramp, ~100 ms stagger, left edge never moves (Oracle sentence building)
  | "mask" //   per-word left-to-right wipe
  | "scale" //  per-word scale 0.92 -> 1 with a short blur-in
  | "type"; //  per-character typing with a caret (Odoo chat bubbles)

export type TypeLineProps = {
  text: string;
  /** kit frame at which the first word starts */
  start?: number;
  mode?: RevealMode;
  /** delay between words (ms). Measured: Oracle append 70-130 ms/word. Default 80. For 'type' it is ms per character (default 34). */
  staggerMs?: number;
  /** duration of one word's reveal (ms). Rise 420, fade/append 120, mask 300, scale 360. */
  durMs?: number;
  ease?: EaseSpec;
  /** font size as % of frame height (Oracle measured: tallest glyph 7.9 % of frame height = font size about 10.5 %; supporting lines 5-6 %). Default 10. */
  sizePct?: number;
  weight?: number;
  boldWeight?: number;
  /** letter-spacing in em, [at reveal start, settled]. Default [0, 0]: animating tracking re-flows the line so later words move as each word lands, which breaks the measured 'left edge never moves' modes. Only use with mode 'rise' or 'scale'. */
  tracking?: readonly [number, number];
  color?: string;
  accent?: string;
  align?: "center" | "left";
  /** max line width in % of frame width (safe margins: keep >= 8 % each side) */
  maxWidthPct?: number;
  lineHeight?: number;
  /** underline draw-on for words marked with _x_ */
  underline?: { drawMs?: number; delayMs?: number; travel?: boolean; color?: string; thicknessEm?: number } ;
  /** leave: kit frame, mode and duration */
  exit?: { at: number; mode?: "cut" | "fade" | "rise"; durMs?: number };
  style?: React.CSSProperties;
};

type Tok = { text: string; bold: boolean; under: boolean; br?: boolean };

const parse = (src: string): Tok[] => {
  const out: Tok[] = [];
  src.split("\n").forEach((line, li, arr) => {
    line
      .split(/\s+/)
      .filter(Boolean)
      .forEach((raw) => {
        let t = raw;
        let bold = false;
        let under = false;
        for (let guard = 0; guard < 4; guard++) {
          if (t.startsWith("*") && t.replace(/[.,?!:;]+$/, "").endsWith("*")) {
            bold = true;
            t = t.replace(/^\*/, "").replace(/\*([.,?!:;]*)$/, "$1");
          } else if (t.startsWith("_") && t.replace(/[.,?!:;]+$/, "").endsWith("_")) {
            under = true;
            t = t.replace(/^_/, "").replace(/_([.,?!:;]*)$/, "$1");
          }
        }
        out.push({ text: t, bold, under });
      });
    if (li < arr.length - 1) out.push({ text: "", bold: false, under: false, br: true });
  });
  return out;
};

export const TypeLine: React.FC<TypeLineProps> = ({
  text,
  start = 0,
  mode = "rise",
  staggerMs,
  durMs,
  ease,
  sizePct = 10,
  weight = 400,
  boldWeight = 600,
  tracking = [0, 0],
  color = C.onStage,
  accent = C.accent,
  align = "center",
  maxWidthPct = 72,
  lineHeight = 1.28,
  underline,
  exit,
  style,
}) => {
  const f = useKitFrame();
  const { width, height, fps } = useKitSize();
  const toks = parse(text);
  const stag = ms(staggerMs ?? (mode === "type" ? 34 : mode === "append" ? 100 : 80), fps);
  const dur = ms(durMs ?? (mode === "rise" ? 420 : mode === "append" ? 120 : mode === "fade" ? 200 : mode === "mask" ? 300 : mode === "scale" ? 360 : 60), fps);
  const e: EaseSpec = ease ?? (mode === "append" || mode === "fade" ? "linear" : "out");
  const size = (sizePct / 100) * height;

  // exit
  const exitMode = exit?.mode ?? "fade";
  const exitP = exit ? prog(f, exit.at, ms(exit.durMs ?? (exitMode === "cut" ? 0 : 240), fps), "inOut") : 0;
  const words = toks.filter((t) => !t.br);
  const trackAt = (p: number) => tracking[0] + (tracking[1] - tracking[0]) * p;

  // underline schedule: words flagged under; travel = head moves word to word while tail retracts
  const underIdx = words.map((w, i) => (w.under ? i : -1)).filter((i) => i >= 0);
  const uDraw = ms(underline?.drawMs ?? 330, fps);
  const uDelay = ms(underline?.delayMs ?? 120, fps);
  const lastWordEnd = words.length ? start + (words.length - 1) * stag + dur : start;

  let wi = -1;
  return (
    <div
      style={{
        position: "absolute",
        left: ((100 - maxWidthPct) / 2 / 100) * width,
        width: (maxWidthPct / 100) * width,
        top: 0,
        bottom: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: align === "center" ? "center" : "flex-start",
        textAlign: align,
        fontFamily: FONT,
        fontSize: size,
        lineHeight,
        color,
        opacity: exitMode === "fade" || exitMode === "cut" ? 1 - exitP : 1,
        ...style,
      }}
    >
      <div style={{ whiteSpace: "pre-wrap", marginRight: "-0.26em" }}>
        {toks.map((t, i) => {
          if (t.br) return <br key={i} />;
          wi += 1;
          const k = wi;
          const t0 = start + k * stag;
          const isType = mode === "type";
          const p = prog(f, t0, isType ? 1 : dur, e);
          const p2 = exitMode === "rise" ? exitP : 0;
          const w = t.bold ? boldWeight : weight;
          const common: React.CSSProperties = {
            display: "inline-block",
            fontWeight: w,
            letterSpacing: `${trackAt(p)}em`,
            marginRight: "0.26em",
            position: "relative",
            whiteSpace: "pre",
          };
          let inner: React.ReactNode;
          if (isType) {
            // per-character typing; each char starts k chars after the previous
            const chars = Array.from(t.text);
            const prior = words.slice(0, k).reduce((n, ww) => n + Array.from(ww.text).length + 1, 0);
            inner = chars.map((ch, ci) => (
              <span key={ci} style={{ opacity: f >= start + (prior + ci) * stag ? 1 : 0 }}>
                {ch}
              </span>
            ));
          } else if (mode === "rise") {
            inner = (
              <span style={{ display: "inline-block", overflow: "hidden", padding: "0.08em 0 0.18em", margin: "-0.08em 0 -0.18em", verticalAlign: "top" }}>
                <span style={{ display: "inline-block", transform: `translateY(${(1 - p + p2) * 115}%)` }}>{t.text}</span>
              </span>
            );
          } else if (mode === "mask") {
            inner = <span style={{ display: "inline-block", clipPath: `inset(-0.2em ${(1 - p) * 100}% -0.2em 0)` }}>{t.text}</span>;
          } else if (mode === "scale") {
            inner = (
              <span
                style={{
                  display: "inline-block",
                  opacity: p,
                  transform: `scale(${0.92 + 0.08 * p})`,
                  filter: p < 1 ? `blur(${(1 - p) * 6}px)` : undefined,
                }}
              >
                {t.text}
              </span>
            );
          } else {
            inner = <span style={{ display: "inline-block", opacity: p }}>{t.text}</span>;
          }

          // underline bar for this word
          let bar: React.ReactNode = null;
          if (t.under && underline !== null) {
            const ui = underIdx.indexOf(k);
            const travel = underline?.travel ?? false;
            const headStart = lastWordEnd + uDelay + (travel ? ui * uDraw : 0);
            const head = prog(f, headStart, uDraw, "linear"); // measured: Oracle underline draws at constant speed (linear RMSE 0.028)
            const tail = travel && ui < underIdx.length - 1 ? prog(f, headStart + uDraw, uDraw, "linear") : 0;
            const th = underline?.thicknessEm ?? 0.09;
            bar = (
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: "-0.1em",
                  height: `${th}em`,
                  background: underline?.color ?? accent,
                  clipPath: `inset(0 ${(1 - head) * 100}% 0 ${tail * 100}%)`,
                  borderRadius: 2,
                }}
              />
            );
          }
          return (
            <span key={i} style={common}>
              {inner}
              {bar}
            </span>
          );
        })}
        {mode === "type" ? (
          <span
            style={{
              display: "inline-block",
              width: "0.06em",
              height: "0.95em",
              marginLeft: "0.04em",
              verticalAlign: "-0.1em",
              background: accent,
              opacity: Math.floor(f / ms(480, fps)) % 2 === 0 || f < start + words.length * stag * 4 ? 1 : 0.0,
            }}
          />
        ) : null}
      </div>
    </div>
  );
};

/** Oracle-style sentence building: layout is fixed, words fade up in reading order, left edge never moves. */
export const TypeAppend: React.FC<Omit<TypeLineProps, "mode">> = (p) => <TypeLine mode="append" align="left" {...p} />;

/** Hard in-place word swap: `prefix` stays, a slot cycles through `words`, one swap every `everyFrames`. */
export const TypeSwap: React.FC<{
  prefix?: string;
  words: string[];
  start?: number;
  everyFrames?: number;
  sizePct?: number;
  color?: string;
  accent?: string;
  /** 1 frame punch: slot scales 1.06 -> 1 over this many frames after every swap */
  punchFrames?: number;
}> = ({ prefix = "", words, start = 0, everyFrames = 18, sizePct = 9, color = C.onStage, accent = C.accent, punchFrames = 4 }) => {
  const f = useKitFrame();
  const { height } = useKitSize();
  const k = Math.max(0, Math.min(words.length - 1, Math.floor((f - start) / everyFrames)));
  const since = f - (start + k * everyFrames);
  const punch = f < start ? 0 : 1 - prog(since, 0, punchFrames, "out");
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT, fontSize: (sizePct / 100) * height, color, opacity: f < start ? 0 : 1 }}>
      <span style={{ fontWeight: 400, marginRight: "0.3em" }}>{prefix}</span>
      <span style={{ fontWeight: 600, color: accent, display: "inline-block", transform: `scale(${1 + 0.06 * punch})`, transformOrigin: "0% 60%" }}>{words[k]}</span>
    </div>
  );
};
