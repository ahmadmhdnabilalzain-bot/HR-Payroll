import React from "react";
import { AbsoluteFill, Audio, Sequence, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, cropStyle } from "../main/parts";
import { Wordmark } from "../main/beats";
import { Shot, Words, Insert, Chips, Counter, Fly, PlaneShot, WhipDefs, Preload, VoCtx, DirCtx, CapCtx, useCap, F30 } from "./Fast";
import vo from "../look2/vo.json";

/* The second look: the same material in the middle rhythm. Shots of 3 to 4 s, transitions of 16 frames, a
 * different transition at every cut, voice without a gap. */
export const LOOK2_FRAMES = Math.round((((vo as any).lines.slice(-1)[0].words.slice(-1)[0].e as number) + 1.3) * 30);
const N = 18;
type Fx = "cut" | "fade" | "focus" | "sweep" | "left" | "right" | "up" | "iris" | "scale" | "push";
const io = Easing.inOut(Easing.cubic);
const FX: React.FC<{ type: Fx; children: React.ReactNode }> = ({ type, children }) => {
  const f = useCurrentFrame();
  const k = io(interpolate(f, [0, N], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  let st: React.CSSProperties = {};
  if (type === "fade") st = { opacity: k };
  if (type === "focus") st = { opacity: k, transform: `scale(${1.04 - 0.04 * k})` };        // no blur on a wrapper: the renderer tiles the frame
  if (type === "left") st = { transform: `translateX(${(1 - k) * 100}%)`, boxShadow: "-60px 0 120px rgba(0,0,0,0.6)" };
  if (type === "right") st = { transform: `translateX(${-(1 - k) * 100}%)`, boxShadow: "60px 0 120px rgba(0,0,0,0.6)" };
  if (type === "up") st = { transform: `translateY(${(1 - k) * 100}%)`, boxShadow: "0 -60px 120px rgba(0,0,0,0.6)" };
  if (type === "sweep") { const x = k * 135; st = { clipPath: `polygon(0 0, ${x}% 0, ${x - 25}% 100%, 0 100%)` }; }
  if (type === "iris") st = { clipPath: `circle(${k * 120}% at 70% 45%)` };
  if (type === "scale") st = { opacity: Math.min(1, k * 1.6), transform: `scale(${1.28 - 0.28 * k})` };
  if (type === "push") st = { opacity: Math.min(1, k * 1.4), transform: `scale(${0.8 + 0.2 * k})` };
  return (
    <AbsoluteFill style={st}>
      {children}
      {type === "sweep" && k < 1 ? <div style={{ position: "absolute", top: -200, bottom: -200, left: `${k * 135 - 14}%`, width: 10, background: "rgba(244,246,248,0.9)", transform: "rotate(13deg)", filter: "blur(6px)" }} /> : null}
    </AbsoluteFill>
  );
};
const W = (line: string, w?: string) => { const l = (vo as any).lines.find((x: any) => x.id === line); const k = w ? l.words.find((x: any) => x.w.toLowerCase().startsWith(w)) : l.words[0]; return (k ?? l.words[0]).s; };
const Stack: React.FC<{ t0: number; items: [string, string, string][] }> = ({ t0, items }) => {
  const t = useCurrentFrame() / F30 + t0, cap = useCap();
  return (
    <div style={{ opacity: cap, position: "absolute", left: 130, top: 300, fontFamily: '"IBM Plex Sans", system-ui, sans-serif', color: C.paper }}>
      {items.map(([text, line, w], i) => { const a = W(line, w) - 0.05, k = io(interpolate(t, [a, a + 0.4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })); return <div key={i} style={{ fontSize: 150, fontWeight: 600, letterSpacing: -5, lineHeight: 1.06, opacity: k, transform: `translateX(${(1 - k) * -70}px) scale(${1 + Math.max(0, t - a) * 0.008})`, transformOrigin: "0 50%", filter: ((1 - k) * 12) > 0.05 ? `blur(${(1 - k) * 12}px)` : undefined, textShadow: "0 8px 60px rgba(0,0,0,0.6)", color: i === items.length - 1 ? C.warm : C.paper }}>{text}</div>; })}
    </div>
  );
};
type Rg = [number, number, number, number];
/* Four screens, one per word, each large enough to read one thing. The next card arrives as the last one leaves,
 * so the frame is never empty, and only one label is on screen at a time. */
const Quad: React.FC<{ t0: number; list: [string, string, Rg, number][] }> = ({ t0, list }) => {
  const t = useCurrentFrame() / F30 + t0, cap = useCap();
  const ease = (a: number, b: number) => io(interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 65% at 66% 45%, rgba(201,204,209,0.14) 0%, rgba(201,204,209,0) 72%)", transform: `scale(${1 + (t - t0) * 0.02})` }} />
      <div style={{ position: "absolute", right: 110, bottom: 58, fontFamily: '"IBM Plex Sans", system-ui, sans-serif', fontSize: 24, color: C.g5, opacity: cap }}>Sample data · Zarqan Demo Bank</div>
      <div style={{ position: "absolute", inset: 0, perspective: 2200, perspectiveOrigin: "68% 50%" }}>
        {list.map(([label, src, r, a], i) => {
          const b = i + 1 < list.length ? list[i + 1][3] : 1e9, e = ease(a, a + 0.42), x = ease(b, b + 0.42);
          if (e <= 0 || x >= 1) return null;
          const pw = Math.min(1120, (640 * r[2]) / r[3]), ph = (pw * r[3]) / r[2], life = Math.max(0, t - a);
          return (
            <div key={i} style={{ position: "absolute", left: 1920 - 150 - pw, top: 550 - ph / 2, width: pw, height: ph, transform: `translateX(${-life * 30}px) translateY(${(1 - e) * 1000 - x * 1000}px) translateZ(${life * 45}px) rotateY(${-(10 + (1 - e) * 4 + x * 4 - life * 1.6)}deg) rotateX(${3.5 - life * 0.4}deg)` }}>   {/* opaque conveyor: one card leaves upward as the next rises, no cross-fade */}
              <div style={{ position: "absolute", inset: 0, borderRadius: 24, overflow: "hidden", backgroundColor: "#fff", boxShadow: "0 70px 180px rgba(0,0,0,0.65), 0 0 0 1.5px rgba(255,255,255,0.16)" }}>
                <div style={{ position: "absolute", inset: 0, ...cropStyle(src, r, pw) }} />
              </div>
            </div>
          );
        })}
      </div>
      {list.map(([label, , , a], i) => {
        const b = i + 1 < list.length ? list[i + 1][3] : 1e9, e = ease(a + 0.14, a + 0.42), x = ease(b - 0.12, b + 0.14);
        if (e <= 0 || x >= 1) return null;
        return (
          <div key={label} style={{ position: "absolute", left: 110, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", fontFamily: '"IBM Plex Sans", system-ui, sans-serif', color: C.paper, opacity: e * (1 - x) * cap, transform: `translateY(${(1 - e) * 46 - x * 46}px)` }}>
            <div style={{ fontSize: 26, letterSpacing: 5, color: C.warm, fontWeight: 500, marginBottom: 18 }}>{`0${i + 1} / 0${list.length}`}</div>
            <div style={{ fontSize: 132, fontWeight: 600, letterSpacing: -4, lineHeight: 1 }}>{label}</div>
          </div>
        );
      })}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 78% 78% at 50% 50%, rgba(0,0,0,0) 58%, rgba(4,6,9,0.5) 100%)" }} />
    </AbsoluteFill>
  );
};
const LD = 0.2;      // the picture leads its line by this much: late enough for the last caption to be read
/* The answer to the question, in the product's own figures: September, each change, October. */
const BR: [string, string, string, string, boolean][] = [
  ["September", "", "953,400.00", "", false], ["Who left", "one leaver, part month", "−22,141.93", "left", true], ["Who joined", "one joiner, part month", "+5,787.10", "joined", true],
  ["What changed", "loan repayments", "−4,950.00", "changed", true], ["", "salary and back pay", "+2,000.00", "changed", false], ["", "leave, three days", "−1,180.64", "changed", false], ["", "overtime", "+816.41", "changed", false],
];
const Bridge: React.FC<{ t0: number }> = ({ t0 }) => {
  const t = useCurrentFrame() / F30 + t0, cap = useCap(), F = '"IBM Plex Sans", system-ui, sans-serif';
  const ease = (a: number, d = 0.35) => io(interpolate(t, [a, a + d], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const end = W("k8", "changed") + 0.75, tot = ease(end, 0.45); let sub = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 45%, rgba(201,204,209,0.12) 0%, rgba(201,204,209,0) 70%)", transform: `scale(${1 + (t - t0) * 0.03})` }} />
      <div style={{ position: "absolute", left: 330, width: 1260, top: 96, fontFamily: F, color: C.paper, opacity: cap, fontFeatureSettings: '"tnum" 1, "lnum" 1', transform: `translateY(${-(t - t0) * 5}px) scale(${1 + (t - t0) * 0.012})`, transformOrigin: "50% 40%" }}>   {/* always moving: no frame repeats */}
        <div style={{ fontSize: 26, letterSpacing: 5, color: C.warm, fontWeight: 500, marginBottom: 26, opacity: ease(t0 + 0.05) }}>OCTOBER NET PAY · WHY IT MOVED</div>
        {BR.map(([head, note, amt, w, strong], i) => {
          const a = w ? W("k8", w) - 0.08 + (w === "changed" ? sub++ * 0.13 : 0) : t0 + 0.15, k = ease(a);
          return (
            <div key={i} style={{ display: "flex", alignItems: "baseline", height: 84, borderTop: head ? `1.5px solid ${C.hair}` : undefined, opacity: k, transform: `translateY(${(1 - k) * 22}px)` }}>
              <div style={{ width: 400, fontSize: 46, fontWeight: 600, paddingTop: 16 }}>{head}</div>
              <div style={{ flex: 1, fontSize: 36, color: C.g3 }}>{note}</div>
              <div style={{ fontSize: i ? 46 : 46, fontWeight: strong || !i ? 600 : 400, color: i ? C.paper : C.g3 }}>{i ? "" : "AED "}{amt}</div>
            </div>
          );
        })}
        <div style={{ display: "flex", alignItems: "baseline", marginTop: 14, paddingTop: 22, borderTop: `3px solid ${C.paper}`, opacity: tot, transform: `translateY(${(1 - tot) * 22}px)` }}>
          <div style={{ width: 400, fontSize: 60, fontWeight: 600 }}>October</div><div style={{ flex: 1 }} />
          <div style={{ fontSize: 96, fontWeight: 600, letterSpacing: -3 }}><span style={{ fontSize: 44, fontWeight: 500, color: C.g5, marginRight: 18 }}>AED</span>933,730<span style={{ fontSize: 56, color: C.g3 }}>.94</span></div>
        </div>
        <div style={{ height: 6, borderRadius: 3, background: C.warm, marginTop: 14, marginLeft: "auto", width: 700 * ease(end + 0.25, 0.4) }} />
      </div>
      <div style={{ position: "absolute", right: 110, bottom: 58, fontFamily: F, fontSize: 24, color: C.g5, opacity: cap }}>Sample data · Zarqan Demo Bank</div>
    </AbsoluteFill>
  );
};
type Sh = [number, Fx, (len: number) => React.ReactNode];
const s = (x: number) => Math.round(x * F30);
const SHOTS: Sh[] = [
  [0, "cut", (len) => <Shot file="F01_take1" from={15} len={len} whip={0} z0={1.03} z1={1.3}><Stack t0={0} items={[["Every month,", "k0", "every"], ["a promise:", "k0", "promise"], ["payroll.", "k0", "payroll"]]} /></Shot>],
  [s(W("k1") - LD), "sweep", (len) => <Shot file="F02a_take1" from={20} len={len} whip={0}><Stack t0={W("k1") - LD} items={[["Every name.", "k1", "every"], ["Every figure.", "k1", "figure"], ["Checked.", "k1", "checked"]]} /></Shot>],
  [s(W("k2") - LD), "focus", (len) => <Shot file="F09_take1" from={20} len={len} whip={0} dark={0.3}><Chips t0={W("k2") - LD} ox={390} oy={480} line="k2" farAt={W("k3")} goneAt={W("k4") - 0.1} /></Shot>],
  [s(W("k2", "bank") - 0.2), "cut", (len) => <Shot file="F05b_take2" from={20} len={len} whip={0} dark={0.2}><Chips t0={W("k2", "bank") - 0.2} ox={390} oy={480} line="k2" farAt={W("k3")} goneAt={W("k4") - 0.1} /><div style={{ position: "absolute", left: 0, right: 0, top: 850 }}><Words line="k3" y={0} size={92} center hot="different" t0={W("k2", "bank") - 0.2} /></div></Shot>],
  [s(W("k4") - LD), "iris", (len) => <Shot file="F09_take2" from={20} len={len} whip={0} z0={1.02} z1={1.1} dark={0.3}><div style={{ position: "absolute", left: 0, top: 0 }}><Words line="k4" y={780} size={78} x={130} hot="days" t0={W("k4") - LD} /></div></Shot>],
  [s(W("k5") - LD), "scale", () => <Counter line="k5" t0={W("k5") - LD} />],
  [s(W("k6") - LD), "focus", () => <Wordmark len={2.4} />],
  [s(W("k8") - LD), "up", () => <Bridge t0={W("k8") - LD} />],
  [s(W("k7") - LD), "right", () => <Quad t0={W("k7") - LD} list={[["People", "x-people", [216, 185, 1224, 620], W("k7") - 0.1], ["Payroll", "x-variance", [250, 300, 1155, 560], W("k7", "payroll") - 0.45], ["Finance", "L10-journal-pr", [216, 395, 1224, 455], W("k7", "finance") - 0.45], ["Controls", "L8-signed", [905, 140, 400, 405], W("k7", "controls") - 0.45]]} />],
  [s(W("k9") - LD), "left", (len) => <PlaneShot src="person-aisha" region={[240, 185, 1180, 330]} kicker="People" head={["One record.", "Every", "employee."]} bg="F10b_take2" bgFrom={20} side={1} len={len} />],
  [s(W("k10") - LD), "fade", (len) => <PlaneShot src="expiring" region={[250, 190, 800, 300]} kicker="Documents and visas" mark={[270, 250, 780, 62]} head={["In one place.", "Flagged early."]} side={-1} len={len} later={{ src: "n-expiring-soon", at: W("k10", "flagged") - W("k10") + LD - 0.35, region: [262, 240, 800, 300] }} />],
  [s(W("k11") - LD), "right", (len) => <PlaneShot src="w8-recruit-board" region={[262, 340, 853, 447]} kicker="Hiring" head={["Stage by stage.", "Against", "a budget."]} bg="F10a_take1" bgFrom={20} side={1} len={len} later={{ src: "x-hiring-budget", at: W("k11", "against") - W("k11") + LD, region: [250, 272, 1160, 608] }} />],
];
const EndFade: React.FC = () => { const f = useCurrentFrame(); return <AbsoluteFill style={{ backgroundColor: "#000", opacity: Math.max(0, Math.min(1, (f - (LOOK2_FRAMES - 16)) / 14)) }} />; };
export const Look2: React.FC<{ audio?: boolean }> = ({ audio = true }) => (
  <VoCtx.Provider value={vo}>
    <DirCtx.Provider value="f30i">
      <AbsoluteFill style={{ backgroundColor: C.deep }}>
        <WhipDefs />
        <Preload caps={["home", "x-people", "x-variance", "L10-journal-pr", "L8-signed", "expiring", "n-expiring-soon", "w8-recruit-board", "x-hiring-budget"]} />
        {SHOTS.map(([a, fx, el], i) => { const b = (i + 1 < SHOTS.length ? SHOTS[i + 1][0] + N : LOOK2_FRAMES); return <Sequence key={i} from={a} durationInFrames={b - a}><CapCtx.Provider value={{ enter: i ? N : 0, exit: i + 1 < SHOTS.length ? b - a - N : 1e9 }}><FX type={fx}>{el(b - a)}</FX></CapCtx.Provider></Sequence>; })}
        <EndFade />
        {audio ? (<><Audio src={staticFile("main/vo_look2.wav")} /><Audio src={staticFile("main/music.wav")} volume={(f) => 0.7 * Math.min(1, f / 10) * Math.min(1, (LOOK2_FRAMES - f) / 30)} /></>) : null}
      </AbsoluteFill>
    </DirCtx.Provider>
  </VoCtx.Provider>
);
