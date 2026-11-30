import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile } from "remotion";
import { FONT, INK, PAPER, easeInOut, easeOut, easeUI, prog } from "../theme";
import { Amt, HideCtx } from "../lib/anim";
import { Figure, Grid, KWords, camAt, camStyle, clamp01, mix, sp, toScreen } from "../lib/fx";
import { useCx } from "../lib/scene";
import { HOME_HERO } from "../lib/cam2";
import { HomeScreen } from "../ui/home";
import { CommandSurface, ExportGrid, MiniPdf, PayslipSheet } from "../ui/extras";
import { Icon, Mark, Switch } from "../ui/shell";

const P = PAPER;
const SHADOW = "0 40px 90px rgba(21,20,15,0.16), 0 8px 24px rgba(21,20,15,0.08)";
const K_W = 6.45;

const Paper: React.FC<{ children: React.ReactNode; bg?: string; f: number; par?: number }> = ({ children, bg = P.bg, f, par = 1 }) => (
  <AbsoluteFill style={{ background: bg, fontFamily: FONT, overflow: "hidden" }}>
    <Grid color="rgba(21,20,15,0.07)" x={-f * 0.45 * par} y={-f * 0.14 * par} step={120} />
    <Grid color="rgba(21,20,15,0.05)" x={-f * 1.2 * par} y={-f * 0.35 * par} step={480} blur={2} op={0.8} />
    {children}
  </AbsoluteFill>
);

/** Reveal wipe from one edge. kind: "right" the new scene comes in from the right edge. */
const Enter: React.FC<{ f: number; kind: "right" | "left" | "up"; dur?: number; children: React.ReactNode }> = ({ f, kind, dur = 28, children }) => {
  const t = prog(f, 0, dur, easeInOut);
  const clip = kind === "right" ? `inset(0 0 0 ${(1 - t) * 100}%)` : kind === "left" ? `inset(0 ${(1 - t) * 100}% 0 0)` : `inset(0 0 ${(1 - t) * 100}% 0)`;
  const sh = kind === "right" ? (1 - t) * 90 : kind === "left" ? -(1 - t) * 90 : 0;
  return (
    <AbsoluteFill style={{ clipPath: t < 1 ? clip : undefined }}>
      <AbsoluteFill style={{ transform: `translateX(${sh}px)` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
const ROWS: [string, number][] = [
  ["Net pay, September", 926410.18], ["Joiner, Hind Al Dhaheri", 17500], ["Overtime, 14 people", 8420], ["Promotion from 1 Oct, Tariq Mansour", 1500],
  ["Leaver, Mariam Yusuf", -16100], ["Unpaid leave, 3 people", -2400], ["Deduction updates", -1599.24],
];
const SRC: [string, string][] = [["Official", "From the law"], ["Secondary", "From a secondary source"], ["Convention", "Our own convention"], ["Unsourced", "Not sourced at all"]];

/** S11: Why this number. The Home figure travels to the corner and the derivation unfolds from it. */
export const S11: React.FC = () => {
  const c = useCx();
  const f = c.f;
  const t = P;
  const p = prog(f, c.start(1) - 18, 34, easeInOut);
  const cam0 = { s: 2.9, x: 430, y: 262 };
  const sz0 = 56 * cam0.s;
  const sp0 = toScreen(cam0, HOME_HERO.x, HOME_HERO.y);
  const x0 = sp0.x + (K_W * sz0) / 2, y0 = sp0.y + sz0 * 0.5;
  const sz1 = 112, x1 = 130 + (K_W * sz1) / 2, y1 = 150;
  const size = mix(sz0, sz1, p), cx = mix(x0, x1, p), cy = mix(y0, y1, p);
  const homeCam = { s: mix(2.9, 1.0, p), x: mix(430, 720, p), y: mix(262, 620, p) };
  const bgBlur = p * 12;
  const lastS = c.start(2);
  const dim = prog(f, lastS - 8, 20, easeInOut);
  const rowsStart = c.wordAt(1, 0);
  const rowDur = Math.max(8, Math.round((c.wordAt(1, 9) - rowsStart) / 9));
  const legS = c.wordAt(1, 10) - 6;
  const RX = 960, RY = 250, RH = 56;
  const all: [string, number, string?][] = [...ROWS, ["Net pay, October", 933730.94, "sum"], ["Gross pay", 938680.94], ["Deductions", -4950], ["Held, 2 people", -25300], ["In the file", 908430.94, "sum"]];
  const conn = prog(f, rowsStart - 6, 36, easeOut);
  return (
    <Enter f={f} kind="right">
      <Paper f={f}>
        <div style={{ position: "absolute", inset: 0, opacity: 1 - p * 0.82, filter: bgBlur > 0.2 ? `blur(${bgBlur}px)` : undefined }}>
          <div style={{ ...camStyle(homeCam), width: 10, height: 10 }}>
            <div style={{ width: 1440, height: 1240, background: t.bg, boxShadow: SHADOW }}>
              <HomeScreen start={-60} rollStart={0} rollDur={1} staticFigure showBelow hideFigure />
            </div>
          </div>
        </div>
        {/* the figure, shared with Home */}
        <div style={{ position: "absolute", left: cx, top: cy, transform: "translate(-50%,-50%)" }}>
          <Figure size={size} draw={() => 0} fill={() => 1} color={t.ink} decColor={t.ink3} aedColor={t.ink2} />
        </div>
        <div style={{ position: "absolute", left: 134, top: 232, width: 760, fontSize: 24, lineHeight: 1.35, color: t.ink2, opacity: p, letterSpacing: "0.01em" }}>October net pay moved by 7,320.76 because of 6 changes.</div>
        {/* connector: figure to the spine of rows */}
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: p }}>
          <path d={`M ${x1 + (K_W * sz1) / 2 + 20} ${y1} H ${RX - 30} V ${RY + 12 * RH - 20}`} fill="none" stroke={t.ink} strokeWidth={1.5} strokeDasharray={2400} strokeDashoffset={2400 * (1 - conn)} />
        </svg>
        {all.map(([a, v, kind], i) => {
          const s = rowsStart + i * rowDur;
          const tt = sp(f, s, { damping: 26, stiffness: 140 });
          const sum = kind === "sum";
          return (
            <div key={a} style={{ position: "absolute", left: RX, top: RY + i * RH, width: 840, height: RH, display: "flex", alignItems: "baseline", justifyContent: "space-between", paddingTop: 10,
              borderTop: sum ? `2px solid ${t.ink}` : undefined, borderBottom: sum ? undefined : `1px solid ${t.line}`, opacity: clamp01(tt * 1.5) * (1 - dim * 0.8), transform: `translateX(${(1 - tt) * 40}px)`, filter: dim > 0.05 ? `blur(${dim * 4}px)` : undefined, boxSizing: "border-box" }}>
              <div style={{ position: "absolute", left: -30, top: sum ? -1 : RH / 2 - 1, width: 30 * clamp01(tt), height: sum ? 2 : 1, background: t.ink }} />
              <span style={{ fontSize: 28, fontWeight: sum ? 600 : 400 }}>{a}</span>
              <Amt v={v} size={28} cur={false} weight={sum ? 600 : 400} sign={i > 0 && v > 0 && !sum && i < 7} decColor={t.ink3} />
            </div>
          );
        })}
        {/* source statuses */}
        <div style={{ position: "absolute", left: 134, top: 330, width: 720, opacity: 1 - dim * 0.9, filter: dim > 0.05 ? `blur(${dim * 5}px)` : undefined }}>
          <div style={{ fontSize: 24, color: t.ink2, opacity: prog(f, legS, 16) }}>How well each rule is sourced</div>
          <div style={{ height: 2, background: t.ink, width: 720 * prog(f, legS, 24, easeOut), marginTop: 12 }} />
          {SRC.map(([a, b], i) => {
            const tt = sp(f, legS + 8 + i * 9, { damping: 26, stiffness: 140 });
            return (
              <div key={a} style={{ display: "flex", alignItems: "baseline", gap: 22, padding: "16px 0", borderBottom: `1px solid ${t.line}`, opacity: clamp01(tt * 1.5), transform: `translateY(${(1 - tt) * 14}px)` }}>
                <span style={{ width: 14, height: 14, flex: "none", background: i === 0 ? t.ink : i === 1 ? t.ink2 : "transparent", border: `2px solid ${t.ink}`, opacity: i === 3 ? 0.6 : 1, transform: "translateY(1px)" }} />
                <span style={{ fontSize: 38, fontWeight: 500, width: 250, letterSpacing: "-0.01em" }}>{a}</span>
                <span style={{ fontSize: 24, color: t.ink2 }}>{b}</span>
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 120, top: 470, width: 820 }}>
          <KWords words={c.words(2)} f={f} size={188} weight={300} color={t.ink} track="-0.05em" lh={0.98} lead={6} blur={16} dur={26} />
        </div>
      </Paper>
    </Enter>
  );
};

/** S12: a payslip slides under a slow camera to what was not calculated. */
export const S12: React.FC = () => {
  const c = useCx();
  const f = c.f;
  const t = P;
  const cam = camAt([
    { f: 0, s: 1.12, x: 400, y: 250 },
    { f: c.end(0) - 10, s: 1.2, x: 400, y: 300 },
    { f: c.start(1) + 10, s: 1.7, x: 400, y: 440 },
    { f: c.end(1) + 30, s: 1.75, x: 400, y: 450 },
  ], f);
  const mv = prog(f, c.end(0) - 6, 34, easeInOut);
  const l0out = prog(f, c.end(0) + 2, 14, easeInOut);
  const hl = c.start(1) + 14;
  const hlOn = Math.round((c.dur(1) * 0.62) / 7);
  return (
    <Enter f={f} kind="up">
      <Paper f={f} bg={t.tone2} par={1.4}>
        <div style={{ ...camStyle(cam, mix(1370, 960, mv), mix(520, 590, mv)), width: 800, boxShadow: SHADOW }}>
          <PayslipSheet start={4} hl={hl} hlOn={hlOn} />
        </div>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 880, opacity: 1 - mv, background: "linear-gradient(to right, rgba(231,228,220,1) 62%, rgba(231,228,220,0))" }} />
        <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: 250, opacity: mv, background: "linear-gradient(to bottom, rgba(231,228,220,1) 55%, rgba(231,228,220,0))" }} />
        <div style={{ position: "absolute", left: 110, top: 190, width: 760, opacity: 1 - l0out }}>
          <KWords words={c.words(0)} f={f} size={92} weight={300} color={t.ink} track="-0.04em" lh={1.04} />
        </div>
        <div style={{ position: "absolute", left: 110, top: 78, width: 1700 }}>
          <KWords words={c.words(1)} f={f} size={70} weight={300} color={t.ink} track="-0.035em" lh={1.1} />
        </div>
      </Paper>
    </Enter>
  );
};

/* ------------------------------------------------------------------ */
const FP = ["8b2e55d1", "3f9a1c07", "c7d04e62", "51ab9f38", "e60c2d94", "0a7f81b3", "b93d6e20"];
const ENT: [number, string, string, string][] = [
  [9, "28 Oct 09:12", "Hanan Al Qasimi", "Salary change decided"],
  [10, "28 Oct 10:40", "Fatima Al Mansoori", "Changes explained, 6 of 6"],
  [11, "28 Oct 11:05", "Rashid Khan", "Leave decided"],
  [12, "28 Oct 13:30", "Aisha Rahman", "Held payments reviewed"],
  [13, "28 Oct 14:02", "Aisha Rahman", "Pay run signed off"],
  [14, "28 Oct 14:20", "Khalid Rahman", "Pay run released"],
];
const MONO = '"DejaVu Sans Mono", "Noto Sans Mono", monospace';

/** S13: two people, and a chained audit trail that notices a changed line. */
export const S13: React.FC = () => {
  const c = useCx();
  const f = c.f;
  const t = P;
  const tamperF = c.end(2) - 54;
  const tamper = prog(f, tamperF, 14, easeUI);
  const tOn = tamper > 0.5;
  const person = (i: number, role: string, who: string, dept: string, at: number, time: string) => {
    const a = sp(f, at, { damping: 24, stiffness: 100 });
    const tick = prog(f, at + 18, 10, easeUI);
    return (
      <div style={{ position: "absolute", left: 140 + i * 900, top: 90, width: 760, borderTop: `2px solid ${t.ink}`, opacity: clamp01(a * 1.5), transform: `translateY(${(1 - a) * 40}px)` }}>
        <div style={{ fontSize: 26, color: t.ink2, marginTop: 20 }}>{role}</div>
        <div style={{ fontSize: 108, fontWeight: 300, letterSpacing: "-0.045em", lineHeight: 1.04, marginTop: 4 }}>{who}</div>
        <div style={{ fontSize: 30, color: t.ink2, marginTop: 6, display: "flex", alignItems: "center", gap: 14 }}>
          {dept}
          <span style={{ display: "inline-flex", alignItems: "center", gap: 10, marginLeft: 10, opacity: tick, color: t.ink }}><span style={{ width: 22, height: 22, background: t.ink, display: "grid", placeItems: "center" }}><Icon n="check" s={15} c={t.onInk} /></span>{time}</span>
        </div>
      </div>
    );
  };
  const neq = sp(f, c.start(1) + Math.round(c.dur(1) * 0.5), { damping: 18, stiffness: 120 });
  const rowsStart = c.start(2) + 4;
  const RH = 72, TY = 500, X = 230;
  return (
    <Enter f={f} kind="left">
      <Paper f={f}>
        <div style={{ position: "absolute", left: 140, top: 300, width: 1640, opacity: 1 - prog(f, c.start(1) - 14, 12, easeInOut), transform: `translateY(${-prog(f, c.start(1) - 14, 12, easeInOut) * 40}px)` }}>
          <KWords words={c.words(0)} f={f} size={150} weight={300} color={t.ink} track="-0.05em" lh={1.02} lead={6} blur={14} dur={24} />
        </div>
        {person(0, "Signs off", "Aisha Rahman", "HR", c.start(1) - 4, "14:02")}
        {person(1, "Releases", "Khalid Rahman", "Finance", c.start(1) + Math.round(c.dur(1) * 0.5), "14:20")}
        <div style={{ position: "absolute", left: 860, top: 120, width: 200, textAlign: "center", fontSize: 190, fontWeight: 200, color: t.ink3, opacity: clamp01(neq * 1.4), transform: `scale(${0.8 + neq * 0.2})` }}>{"≠"}</div>
        <div style={{ position: "absolute", left: X - 70, top: TY - 60, width: 1700 }}>
          <div style={{ display: "flex", fontSize: 22, color: t.ink3, padding: "0 0 14px 70px", borderBottom: `2px solid ${t.ink}`, opacity: prog(f, rowsStart - 6, 16, easeUI) }}>
            <div style={{ width: 90 }}>Entry</div><div style={{ width: 230 }}>When</div><div style={{ width: 380 }}>Who</div><div style={{ flex: 1 }}>Action</div><div style={{ width: 500 }}>Fingerprint, linked to the one before</div>
          </div>
        </div>
        {/* the chain: a rail of linked entries */}
        {ENT.map(([n, when, who, act], i) => {
          const isT = n === 11;
          const tt = sp(f, rowsStart + i * 9, { damping: 26, stiffness: 140 });
          const hit = isT && tOn;
          const y = TY + i * RH;
          const link = i < 5;
          const broken = tOn && n === 11; // the link below entry 11 no longer fits
          return (
            <React.Fragment key={n}>
              <div style={{ position: "absolute", left: X - 52, top: y + RH / 2 - 9, width: 18, height: 18, borderRadius: 9, boxSizing: "border-box", border: `2px solid ${hit ? t.warning : t.ink}`, background: hit ? t.bg : t.ink, opacity: tt }} />
              {link && <div style={{ position: "absolute", left: X - 44, top: y + RH / 2 + 9, width: 2, height: RH - 18, background: broken ? undefined : t.ink, backgroundImage: broken ? `repeating-linear-gradient(${t.warning} 0 5px, transparent 5px 10px)` : undefined, opacity: tt, transform: `scaleY(${clamp01(tt)})`, transformOrigin: "0 0" }} />}
              <div style={{ position: "absolute", left: X, top: y, width: 1560, height: RH, display: "flex", alignItems: "center", fontSize: 29, borderBottom: `1px solid ${t.line}`, opacity: clamp01(tt * 1.5), transform: `translateY(${(1 - tt) * 12}px)`, background: hit ? "rgba(128,124,112,.18)" : "transparent" }}>
                <div style={{ width: 90, color: t.ink3, fontFeatureSettings: '"tnum" 1' }}>{n}</div>
                <div style={{ width: 230, color: t.ink2, fontSize: 25 }}>{when}</div>
                <div style={{ width: 380 }}>{who}</div>
                <div style={{ flex: 1 }}>{act}{hit && <span style={{ color: t.ink2 }}> (edited)</span>}</div>
                <div style={{ width: 500, fontFamily: MONO, fontSize: 24, color: hit ? t.warning : t.ink2 }}>
                  {hit ? <><Mark kind="warn" tone={t} />{"≠ "}</> : null}{FP[i + 1]} <span style={{ color: t.ink3 }}>{"←"} {FP[i]}</span>
                </div>
              </div>
            </React.Fragment>
          );
        })}
        <div style={{ position: "absolute", left: X, top: TY + 6 * RH + 28, fontSize: 40, display: "flex", alignItems: "center", opacity: prog(f, rowsStart + 62, 16, easeUI) }}>
          {tOn ? <><Mark kind="warn" tone={t} size={14} /><span style={{ marginLeft: 4 }}>Chain broken at entry 11: its fingerprint no longer matches</span></>
            : <><Mark kind="done" tone={t} size={14} /><span style={{ marginLeft: 4 }}>Chain checked: all 14 entries fit</span></>}
        </div>
      </Paper>
    </Enter>
  );
};

/** S14: one switch; three planes mask as a sweep passes. */
export const S14: React.FC = () => {
  const c = useCx();
  const f = c.f;
  const t = P;
  const flipAt = c.start(0) + Math.round(c.dur(0) * 0.5);
  const sw = sp(f, flipAt, { damping: 30, stiffness: 260 });
  const sweepX = interpolate(f, [flipAt + 2, flipAt + 26], [-100, 2020], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeInOut });
  const starts = [c.start(1), c.start(1) + Math.round(c.dur(1) * 0.36), c.start(1) + Math.round(c.dur(1) * 0.68)];
  const lab = (i: number, text: string) => {
    const on = prog(f, starts[i], 10, easeUI);
    return <div style={{ marginTop: 26, fontSize: 40, fontWeight: 500, letterSpacing: "-0.01em", color: on > 0.4 ? t.ink : t.ink3 }}>{text}<div style={{ height: 2, width: `${on * 100}%`, background: t.ink, marginTop: 8 }} /></div>;
  };
  const panes: { x: number; y: number; w: number; z: number; blur: number; node: React.ReactNode; label: string; at: number }[] = [
    { x: 90, y: 290, w: 520, z: 1.3, blur: 0, label: "On screen", at: 0, node: (
      <div style={{ height: 470, border: `1px solid ${t.line}`, background: t.tone, padding: 36, boxSizing: "border-box" }}>
        <div style={{ fontSize: 15, color: t.ink2 }}>October 2026 net pay · 148 people</div>
        <div style={{ marginTop: 18 }}><Amt v={933730.94} size={56} weight={300} curSize={22} /></div>
        <div style={{ fontSize: 17, color: t.ink2, marginTop: 26, display: "flex", flexDirection: "column", gap: 14 }}>
          <div>Gross <Amt v={938680.94} size={17} cur={false} decColor={t.ink} color={t.ink} /></div>
          <div>Held <Amt v={25300} size={17} cur={false} decColor={t.ink} color={t.ink} /></div>
          <div>In the file <Amt v={908430.94} size={17} cur={false} decColor={t.ink} color={t.ink} /></div>
        </div>
      </div>) },
    { x: 790, y: 320, w: 460, z: 1.28, blur: 0.6, label: "In exports", at: 1, node: <div style={{ height: 470 }}><ExportGrid /></div> },
    { x: 1420, y: 290, w: 360, z: 1.26, blur: 0, label: "On the PDF", at: 2, node: <MiniPdf /> },
  ];
  return (
    <Enter f={f} kind="up" dur={24}>
      <Paper f={f}>
        <div style={{ position: "absolute", left: 100, top: 60, width: 1000 }}>
          <KWords words={c.words(0)} f={f} size={104} weight={300} color={t.ink} track="-0.045em" lh={1.02} />
        </div>
        <div style={{ position: "absolute", left: 1440, top: 110, transform: "scale(3)", transformOrigin: "0 0" }}><Switch on={sw} label="Hide amounts" tone={t} /></div>
        {panes.map((p, i) => {
          const a = sp(f, c.start(0) - 14 + i * 5, { damping: 26, stiffness: 100 });
          const hide = sweepX > p.x + (p.w * p.z) / 2 ? 1 : 0;
          return (
            <div key={p.label} style={{ position: "absolute", left: p.x, top: p.y, width: p.w, transform: `translateY(${(1 - a) * 80}px) scale(${p.z})`, transformOrigin: "0 0", opacity: clamp01(a * 1.5), filter: p.blur ? `blur(${p.blur}px)` : undefined }}>
              <HideCtx.Provider value={hide}>
                <div style={{ boxShadow: SHADOW }}>{p.node}</div>
              </HideCtx.Provider>
              <div style={{ transform: `scale(${1 / 1.0})` }}>{lab(i, p.label)}</div>
            </div>
          );
        })}
        {/* the sweep */}
        <div style={{ position: "absolute", left: sweepX, top: 300, width: 2, height: 720, background: t.ink, opacity: sweepX > -90 && sweepX < 2010 ? 0.9 : 0 }} />
        <div style={{ position: "absolute", left: sweepX - 160, top: 300, width: 160, height: 720, background: `linear-gradient(to right, rgba(250,249,246,0), rgba(21,20,15,0.10))`, opacity: sweepX > -90 && sweepX < 2010 ? 1 : 0 }} />
      </Paper>
    </Enter>
  );
};

/** A phone: ink bezel, rounded rectangle. */
const PhoneFrame: React.FC<{ scroll: number; w?: number }> = ({ scroll, w = 380 }) => {
  const t = P;
  const bez = 20, h = Math.round(w * 2.2);
  const shotH = (1500 / 360) * w;
  return (
    <div style={{ width: w + bez * 2, height: h + bez * 2, background: t.ink, borderRadius: 66, padding: bez, boxSizing: "border-box", boxShadow: SHADOW }}>
      <div style={{ width: w, height: h, borderRadius: 48, overflow: "hidden", background: t.bg, position: "relative" }}>
        <Img src={staticFile("shots/home-phone-3x.png")} style={{ position: "absolute", left: 0, top: -scroll * (shotH - h), width: w, height: shotH }} />
        <div style={{ position: "absolute", left: "50%", top: 10, transform: "translateX(-50%)", width: 92, height: 24, borderRadius: 12, background: t.ink }} />
      </div>
    </div>
  );
};

/** S15: split screen. Arabic, right to left, beside the phone; then the command surface answering. */
export const S15: React.FC = () => {
  const c = useCx();
  const f = c.f;
  const t = P;
  const a = sp(f, 4, { damping: 26, stiffness: 90 });
  const split = sp(f, c.start(1) - 4, { damping: 28, stiffness: 80 });
  const phone = sp(f, c.start(1) + 2, { damping: 24, stiffness: 70 });
  const scroll = prog(f, c.start(1) + 20, c.dur(1) + 60, easeInOut) * 0.38;
  const out = prog(f, c.start(2) - 8, 20, easeInOut);
  const chars = Math.min(19, Math.max(0, Math.floor((f - (c.start(2) + 14)) / 2.2)));
  const res = prog(f, c.start(2) + 14 + 19 * 2.2, 14, easeUI);
  const cmdIn = sp(f, c.start(2) + 6, { damping: 24, stiffness: 90 });
  const CROP = { x: 330, y: 60, w: 1110, h: 640 }, ZR = 1.2;
  const dw = CROP.w * ZR, dh = CROP.h * ZR;
  const ds = mix(1, 0.86, split);
  const dl = mix(250, 60, split), dt = mix(210, 290, split);
  return (
    <Enter f={f} kind="right">
      <Paper f={f}>
        <div style={{ position: "absolute", inset: 0, opacity: 1 - out, transform: `scale(${1 - out * 0.04})`, filter: out > 0.02 ? `blur(${out * 10}px)` : undefined }}>
          {/* desktop, Arabic, right to left: the real page, cropped to the hero so the text reads */}
          <div style={{ position: "absolute", left: dl, top: dt + (1 - a) * 60, width: dw, height: dh, overflow: "hidden", transformOrigin: "0 0", transform: `scale(${ds})`, opacity: clamp01(a * 1.5), boxShadow: SHADOW, border: `1px solid ${t.line}`, background: t.bg }}>
            <Img src={staticFile("shots/home-rtl-2x.png")} style={{ position: "absolute", left: -CROP.x * ZR, top: -CROP.y * ZR, width: 1440 * ZR, height: 900 * ZR }} />
          </div>
          {/* phone */}
          <div style={{ position: "absolute", left: mix(2000, 1235, phone), top: 36, opacity: clamp01(phone * 1.5) }}><PhoneFrame scroll={scroll} w={430} /></div>
          {/* captions, big, on the voice */}
          <div style={{ position: "absolute", left: 90, top: 60, width: 1100, opacity: 1 - prog(f, c.start(1) - 8, 10) }}>
            <KWords words={c.words(0)} f={f} size={96} weight={300} color={t.ink} track="-0.045em" lh={1} />
          </div>
          <div style={{ position: "absolute", left: 90, top: 60, width: 1100, opacity: 1 }}>
            <KWords words={c.words(1)} f={f} size={104} weight={300} color={t.ink} track="-0.045em" lh={1} />
          </div>
        </div>
        <div style={{ position: "absolute", left: 110, top: 80, width: 1700, opacity: prog(f, c.start(2), 4) }}>
          <KWords words={c.words(2)} f={f} size={66} weight={300} color={t.ink} track="-0.035em" lh={1.08} />
        </div>
        <div style={{ position: "absolute", left: 960 - (860 * 1.5) / 2, top: 330, transformOrigin: "0 0", transform: `translateY(${(1 - cmdIn) * 60}px) scale(1.5)`, opacity: clamp01(cmdIn * 1.5) }}>
          <div style={{ boxShadow: SHADOW }}><CommandSurface chars={chars} res={res} /></div>
        </div>
      </Paper>
    </Enter>
  );
};
