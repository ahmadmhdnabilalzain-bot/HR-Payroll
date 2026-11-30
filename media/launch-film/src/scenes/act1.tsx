import React from "react";
import { interpolate } from "remotion";
import { FONT, easeInOut, easeOut, easeUI, prog } from "../theme";
import { Amt, Hairline, Rise, Words } from "../lib/anim";
import { useCues, useTone } from "../lib/scene";

const Fill: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const tone = useTone();
  return <div style={{ position: "absolute", inset: 0, background: tone.bg, fontFamily: FONT, overflow: "hidden" }}>{children}</div>;
};

/** S01: ink, a hairline draws, a small line of type. No voice. */
export const S01: React.FC = () => {
  const { frame } = useCues();
  const tone = useTone();
  return (
    <Fill>
      <div style={{ position: "absolute", left: 360, top: 540 }}>
        <Hairline start={14} dur={70} width={1200} color={tone.ink} />
      </div>
      <div style={{ position: "absolute", left: 360, top: 572 }}>
        <Words text="Month end." start={56} span={6} size={26} weight={400} color={tone.ink3} track="0.01em" />
      </div>
      <div style={{ position: "absolute", right: 360, top: 572, fontSize: 26, color: tone.ink3, opacity: prog(frame, 70, 20, easeUI), fontFeatureSettings: '"tnum" 1' }}>28 October</div>
    </Fill>
  );
};

/** S02: the ritual. */
export const S02: React.FC = () => {
  const c = useCues();
  const tone = useTone();
  const dim = prog(c.frame, c.start(1), 24, easeUI);
  return (
    <Fill>
      <div style={{ position: "absolute", left: 200, top: 250, width: 1300 }}>
        <Words text="Every month, a company does the same quiet, difficult thing." start={c.start(0)} span={Math.round(c.dur(0) * 0.8)} size={68} weight={300}
          color={dim > 0 ? `rgba(242,240,234,${1 - dim * 0.62})` : tone.ink} track="-0.025em" lh={1.12} />
      </div>
      <div style={{ position: "absolute", left: 200, top: 560 }}>
        <Hairline start={c.start(1)} dur={40} width={160} weight={2} color={tone.ink} />
      </div>
      <div style={{ position: "absolute", left: 200, top: 596 }}>
        <Words text="It pays its people." start={c.start(1) + 6} span={Math.round(c.dur(1) * 0.7)} size={132} weight={500} color={tone.ink} track="-0.035em" />
      </div>
    </Fill>
  );
};

const Sheet: React.FC<{ title: string; v: string; sub: string; start: number; drift: number; dx: number; dy: number; rot: number; x: number; y: number }> = ({ title, v, sub, start, drift, dx, dy, rot, x, y }) => {
  const c = useCues();
  const tone = useTone();
  const t = prog(c.frame, start, 26, easeOut);
  const bars = [0.82, 0.6, 0.74, 0.5];
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 560, height: 316, background: tone.tone, border: `1px solid ${tone.line}`, borderRadius: 8, boxSizing: "border-box", padding: 34,
      opacity: t, transform: `translate(${dx * drift}px, ${dy * drift + (1 - t) * 30}px) rotate(${rot * drift}deg)` }}>
      <div style={{ fontSize: 20, letterSpacing: "0.06em", textTransform: "uppercase", color: tone.ink3 }}>{title}</div>
      <div style={{ fontSize: 92, fontWeight: 300, marginTop: 10, color: tone.ink, fontFeatureSettings: '"tnum" 1', letterSpacing: "-0.02em" }}>{v}</div>
      <div style={{ fontSize: 20, color: tone.ink3, marginTop: 0 }}>{sub}</div>
      <div style={{ marginTop: 18 }}>
        {bars.map((b, i) => <div key={i} style={{ height: 3, width: `${b * 100}%`, background: tone.line, marginTop: 9 }} />)}
      </div>
    </div>
  );
};

/** S03: four tools that disagree. Illustrative headcounts, not product data. */
export const S03: React.FC = () => {
  const c = useCues();
  const tone = useTone();
  const drift = prog(c.frame, c.start(4) + 10, 70, easeInOut);
  const sym = prog(c.frame, c.start(4) + 24, 24, easeOut);
  const base = [{ x: 380, y: 170 }, { x: 980, y: 170 }, { x: 380, y: 594 }, { x: 980, y: 594 }];
  const dir = [[-1, -1, -1.2], [1, -1, 1], [-1, 1, 0.8], [1, 1, -1.4]];
  const data = [["Hours", "148", "people counted"], ["Leave", "151", "people counted"], ["Salaries", "147", "people counted"], ["Books", "148", "people counted"]];
  return (
    <Fill>
      {data.map((d, i) => (
        <Sheet key={d[0]} title={d[0]} v={d[1]} sub={d[2]} start={c.start(i)} drift={drift} dx={dir[i][0] * 170} dy={dir[i][1] * 60} rot={dir[i][2]} x={base[i].x} y={base[i].y} />
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 420, textAlign: "center", fontSize: 240, fontWeight: 200, color: tone.ink, opacity: sym, transform: `scale(${0.9 + sym * 0.1})` }}>{"≠"}</div>
    </Fill>
  );
};

/** S04: one figure, no context. */
export const S04: React.FC = () => {
  const c = useCues();
  const tone = useTone();
  const t = prog(c.frame, 6, 50, easeOut);
  const blur = interpolate(c.frame, [c.start(0), c.end(0)], [0, 0], { extrapolateLeft: "clamp" });
  return (
    <Fill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", opacity: t, transform: `scale(${1.0 + (1 - t) * 0.06 + c.frame * 0.00012})` }}>
        <Amt v={933730.94} size={224} weight={300} curSize={64} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 660, display: "flex", justifyContent: "center" }}>
        <Words text="Why is it this?" start={c.start(1) - 4} span={14} size={58} weight={300} color={tone.ink2} align="center" />
      </div>
      <div style={{ position: "absolute", left: 960 - 60, top: 760, filter: `blur(${blur}px)` }}>
        <Hairline start={c.end(1) + 6} dur={36} width={120} weight={2} color={tone.ink} fromCenter />
      </div>
    </Fill>
  );
};

/** S05: title on paper. */
export const S05: React.FC = () => {
  const c = useCues();
  const tone = useTone();
  const m = prog(c.frame, c.start(0), 26, easeOut);
  return (
    <Fill>
      <div style={{ position: "absolute", left: 0, right: 0, top: 290, display: "flex", justifyContent: "center", alignItems: "center", gap: 36, opacity: m, transform: `translateY(${(1 - m) * 24}px)` }}>
        <div style={{ width: 120, height: 120, borderRadius: 14, background: tone.ink, color: tone.onInk, display: "grid", placeItems: "center", fontSize: 76, fontWeight: 700 }}>M</div>
        <div style={{ fontSize: 144, fontWeight: 600, letterSpacing: "-0.04em", color: tone.ink }}>MubinFlow</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560, display: "flex", justifyContent: "center" }}>
        <Hairline start={c.start(1) - 6} dur={40} width={760} color={tone.ink} fromCenter />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 606, display: "flex", justifyContent: "center" }}>
        <Words text="HR, payroll and finance for companies in the UAE." start={c.start(1)} span={Math.round(c.dur(1) * 0.7)} size={44} weight={400} color={tone.ink2} align="center" track="-0.01em" />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 720, display: "flex", justifyContent: "center" }}>
        <Words text="One platform." start={c.start(2)} span={10} size={64} weight={500} color={tone.ink} align="center" />
      </div>
    </Fill>
  );
};
