import React from "react";
import { FONT, easeOut, prog } from "../theme";
import { Hairline, Words } from "../lib/anim";
import { useCues, useTone } from "../lib/scene";

const Fill: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const tone = useTone();
  return <div style={{ position: "absolute", inset: 0, background: tone.bg, fontFamily: FONT, overflow: "hidden" }}>{children}</div>;
};

const Mark: React.FC<{ size: number }> = ({ size }) => {
  const tone = useTone();
  return <div style={{ width: size, height: size, borderRadius: size * 0.12, background: tone.ink, color: tone.onInk, display: "grid", placeItems: "center", fontSize: size * 0.63, fontWeight: 700 }}>M</div>;
};

/** S16: the close, on ink. */
export const S16: React.FC = () => {
  const c = useCues();
  const tone = useTone();
  const m = prog(c.frame, c.start(0), 22, easeOut);
  return (
    <Fill>
      <div style={{ position: "absolute", left: 200, top: 130, display: "flex", alignItems: "center", gap: 16, opacity: m, transform: `translateY(${(1 - m) * 12}px)`, fontSize: 32, fontWeight: 600, letterSpacing: "-0.02em", color: tone.ink }}>
        <Mark size={44} />MubinFlow
      </div>
      <div style={{ position: "absolute", left: 200, top: 440 }}>
        <Words text="Figures you can question," start={c.start(1)} span={14} size={124} weight={300} track="-0.035em" />
        <Words text="and a trail you can check." start={c.start(1) + Math.round(c.dur(1) * 0.42)} span={16} size={124} weight={300} track="-0.035em" color={tone.ink2} style={{ marginTop: 6 }} />
      </div>
      <div style={{ position: "absolute", left: 200, top: 410 }}>
        <Hairline start={c.start(1) - 6} dur={40} width={160} weight={2} color={tone.ink} />
      </div>
    </Fill>
  );
};

/** S17: the end card. Wordmark only. */
export const S17: React.FC = () => {
  const c = useCues();
  const t = prog(c.frame, 12, 40, easeOut);
  return (
    <Fill>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 26, opacity: t, transform: `translateY(${(1 - t) * 14}px)` }}>
        <Mark size={96} />
        <div style={{ fontSize: 112, fontWeight: 600, letterSpacing: "-0.04em" }}>MubinFlow</div>
      </div>
    </Fill>
  );
};
