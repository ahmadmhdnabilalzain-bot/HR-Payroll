import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, DeviceFrame, FONT, Stage, TypeLine, lerp, prog, useKitFrame } from "../kit";
import { Ribbon, SampleTag, ZoomWindow } from "./parts";
import vo from "./vo.json";
import cutsJson from "./cuts.json";

export const FPS = 30;
export const OVERLAP = 10; // frames a scene starts under the previous one; its intro covers them

type F = readonly [number, number];
export type Shot = { src: string; f0: F; f1?: F; z0?: number; z1?: number };

export type ModuleDef = {
  scene: string; // vo scene id
  idx: number; // ribbon position (0..15)
  layout: "full" | "splitR" | "splitL" | "paper";
  title: string;
  kicker: string;
  intro: "mask" | "push" | "rise" | "scale";
  shots: Shot[]; // each shot is one capture window with its own camera move, cut at sentence starts (cuts.json)
};

// Focus (f0, f1) is the top-left corner of the visible region as fractions of the 1440x900 capture; zoom 1 = whole width.
// x = 0.165 clears the left rail (its count badges) in the product's own screens.
export const MODULE_SCENES: ModuleDef[] = [
  { scene: "people", idx: 0, layout: "splitR", intro: "push", kicker: "People", title: "One record\nper *person*",
    shots: [{ src: "people", f0: [0.165, 0.08], f1: [0.165, 0.14], z0: 1.5, z1: 1.7 }, { src: "person", f0: [0.165, 0.1], f1: [0.165, 0.22], z0: 1.7, z1: 1.9 }] },
  { scene: "documents", idx: 1, layout: "paper", intro: "rise", kicker: "Documents and letters", title: "Letters with a *code*",
    shots: [{ src: "letters", f0: [0.165, 0.1], f1: [0.165, 0.2], z0: 1.4, z1: 1.7 }, { src: "verify", f0: [0.165, 0.1], f1: [0.165, 0.18], z0: 1.5, z1: 1.8 }] },
  { scene: "leave", idx: 2, layout: "splitL", intro: "mask", kicker: "Leave and time", title: "Leave,\n*counted*",
    shots: [{ src: "me-leave", f0: [0.165, 0.05], f1: [0.165, 0.15], z0: 1.7, z1: 1.9 }] },
  { scene: "attendance", idx: 3, layout: "full", intro: "push", kicker: "Attendance and shifts", title: "Clocks, rosters, *flags*",
    shots: [{ src: "attendance", f0: [0.165, 0.08], f1: [0.165, 0.16], z0: 1.7, z1: 1.9 }, { src: "shifts", f0: [0.165, 0.2], f1: [0.165, 0.3], z0: 1.7, z1: 1.9 }] },
  { scene: "expenses", idx: 4, layout: "paper", intro: "mask", kicker: "Expenses", title: "Claims, *decided*",
    shots: [{ src: "expenses-hr", f0: [0.08, 0.12], f1: [0.08, 0.2], z0: 1.7, z1: 1.9 }, { src: "bills", f0: [0.165, 0.28], f1: [0.165, 0.36], z0: 1.6, z1: 1.8 }] },
  { scene: "hiring", idx: 5, layout: "splitR", intro: "rise", kicker: "Hiring", title: "Hiring starts as a *request*",
    shots: [{ src: "hiring", f0: [0.165, 0.1], f1: [0.165, 0.2], z0: 1.7, z1: 1.9 }] },
  { scene: "ops", idx: 6, layout: "full", intro: "push", kicker: "Operations and tasks", title: "Daily work, *owned*",
    shots: [{ src: "tasks", f0: [0.165, 0.05], f1: [0.165, 0.12], z0: 1.5, z1: 1.7 }] },
  { scene: "payroll", idx: 7, layout: "full", intro: "scale", kicker: "Payroll", title: "October, one *figure*",
    shots: [{ src: "home", f0: [0.165, 0.38], f1: [0.165, 0.4], z0: 2.3, z1: 2.6 }] },
  { scene: "explain", idx: 8, layout: "full", intro: "mask", kicker: "Explain every figure", title: "Every figure has a *source*",
    shots: [{ src: "why", f0: [0.7, 0.12], f1: [0.7, 0.3], z0: 2.4, z1: 2.4 }, { src: "payslip", f0: [0.165, 0.28], f1: [0.165, 0.4], z0: 1.9, z1: 2.1 }] },
  { scene: "wps", idx: 9, layout: "paper", intro: "rise", kicker: "Salary file checks", title: "Checked before it *leaves*",
    shots: [{ src: "payrun-check", f0: [0.03, 0.2], f1: [0.03, 0.26], z0: 1.5, z1: 1.7 }, { src: "payrun-review", f0: [0.03, 0.22], f1: [0.03, 0.27], z0: 1.6, z1: 1.8 }] },
  { scene: "signoff", idx: 10, layout: "splitL", intro: "push", kicker: "Sign-off and audit trail", title: "Signed, released, *traced*",
    shots: [{ src: "payrun-approve", f0: [0.05, 0.1], f1: [0.05, 0.2], z0: 1.8, z1: 2.0 },
      { src: "audit", f0: [0.165, 0.08], f1: [0.165, 0.18], z0: 1.7, z1: 1.9 },
      { src: "audit-checked", f0: [0.165, 0.15], f1: [0.165, 0.2], z0: 2.0, z1: 2.2 }] },
  { scene: "ledger", idx: 11, layout: "splitR", intro: "scale", kicker: "Accounting inside the product", title: "The books,\n*inside*",
    shots: [{ src: "ledger-journals", f0: [0.165, 0.42], f1: [0.165, 0.5], z0: 1.7, z1: 1.9 }, { src: "statement", f0: [0.165, 0.2], f1: [0.165, 0.3], z0: 1.6, z1: 1.8 }] },
  { scene: "reports", idx: 12, layout: "paper", intro: "scale", kicker: "Reports and PDFs", title: "Reports, with *sources*",
    shots: [{ src: "rep-variance", f0: [0.165, 0.08], f1: [0.165, 0.2], z0: 1.5, z1: 1.7 }, { src: "rep-summary", f0: [0.165, 0.08], f1: [0.165, 0.16], z0: 1.5, z1: 1.7 }] },
  { scene: "hide", idx: 13, layout: "full", intro: "mask", kicker: "Hide amounts", title: "Hide every *amount*",
    shots: [{ src: "home-hidden", f0: [0.165, 0.3], f1: [0.165, 0.34], z0: 2.2, z1: 2.4 }, { src: "it-audit", f0: [0.165, 0.5], f1: [0.165, 0.56], z0: 2.0, z1: 2.1 }] },
  { scene: "uae", idx: 14, layout: "splitL", intro: "push", kicker: "The UAE workforce", title: "Emiratisation,\n*counted*",
    shots: [{ src: "emirati", f0: [0.165, 0.08], f1: [0.165, 0.1], z0: 2.2, z1: 2.3 }, { src: "pension", f0: [0.165, 0.1], f1: [0.165, 0.2], z0: 1.7, z1: 1.9 }] },
];

const LAYOUT = {
  full: { box: { x: 960, y: 470, w: 1560, h: 700 }, title: { left: 160, width: 1600, top: 870, bottom: 150, align: "center" as const, size: 5.4 } },
  splitR: { box: { x: 1260, y: 480, w: 1100, h: 700 }, title: { left: 110, width: 600, top: 0, bottom: 0, align: "left" as const, size: 8 } },
  splitL: { box: { x: 660, y: 480, w: 1100, h: 700 }, title: { left: 1260, width: 560, top: 0, bottom: 0, align: "left" as const, size: 8 } },
  paper: { box: { x: 960, y: 560, w: 1500, h: 640 }, title: { left: 160, width: 1600, top: 40, bottom: 820, align: "center" as const, size: 6.2 } },
};

/** Scene entrance. Its progress reaches 1 on the last overlap frame, so the join has no sliver frame. */
const Intro: React.FC<{ kind: ModuleDef["intro"]; children: React.ReactNode }> = ({ kind, children }) => {
  const f = useKitFrame();
  const p = prog(f, 0, OVERLAP - 1, "outCubic");
  let style: React.CSSProperties = {};
  if (kind === "push") style = { transform: `translateX(${(1 - p) * 1920}px)` };
  else if (kind === "rise") style = { transform: `translateY(${(1 - p) * 1080}px)` };
  else if (kind === "scale") style = { transform: `scale(${lerp(1.12, 1, p)})`, opacity: Math.min(1, p * 3) };
  else style = { clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` };
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
};

/** Absolute seconds of a scene's start (first line start minus lead) and of its shot cuts, from cuts.json. */
export const cutsOf = (scene: string) => (cutsJson as Record<string, { start: number; cuts: number[] }>)[scene];

/** localCuts: scene-local frames at which shots 1..n-1 start. */
export const ModuleScene: React.FC<{ def: ModuleDef; dur: number; cuts: number[] }> = ({ def, dur, cuts }) => {
  const f = useKitFrame();
  const L = LAYOUT[def.layout];
  const paper = def.layout === "paper";
  const ink = paper ? C.ink : C.onStage;
  let k = 0;
  cuts.forEach((c, i) => {
    if (f >= c) k = i + 1;
  });
  const shot = def.shots[Math.min(k, def.shots.length - 1)];
  const start = k === 0 ? 0 : cuts[k - 1];
  const end = k < cuts.length ? cuts[k] : dur;
  const pin = prog(f, start, 7, "outCubic");
  return (
    <Intro kind={def.intro}>
      <Stage tone={paper ? "paper" : "stage"} light={0.55}>
        <div key={k} style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: k === 0 ? undefined : `scale(${lerp(1.045, 1, pin)})`, opacity: k === 0 ? 1 : Math.min(1, pin * 2.5) }}>
          <ZoomWindow src={shot.src} {...L.box} f0={shot.f0} f1={shot.f1} z0={shot.z0} z1={shot.z1} start={start} dur={end - start} bar elevation={paper ? 0.5 : 0.8} />
        </div>
        <div style={{ position: "absolute", left: def.layout === "splitL" ? 1260 : 120, top: def.layout === "splitR" || def.layout === "splitL" ? 330 : 46, fontFamily: FONT, fontSize: 26, color: paper ? C.ink3 : C.onStage2, letterSpacing: 0.3, display: paper ? "none" : "block" }}>
          {def.kicker}
        </div>
        <TypeLine
          text={def.title}
          start={10}
          mode="rise"
          sizePct={L.title.size}
          align={L.title.align}
          maxWidthPct={100}
          color={ink}
          accent={paper ? C.accentDeep : C.accent}
          underline={{ delayMs: 160, color: paper ? C.accentDeep : C.accent }}
          style={{ left: L.title.left, width: L.title.width, top: L.title.top, bottom: L.title.bottom }}
        />
        <Ribbon index={def.idx} dark={!paper} />
        <SampleTag color={paper ? C.ink3 : C.onStage2} />
      </Stage>
    </Intro>
  );
};

/* ------------------------------------------------------------------ open, reveal, arabic, close */

const T = (id: string) => vo.lines.find((l) => l.id === id)!;
const sec = (s: number) => Math.round(s * FPS);

const Card: React.FC<{ at: number; len: number; text: string; bold?: boolean }> = ({ at, len, text, bold }) => {
  const f = useKitFrame();
  if (f < at || f >= at + len) return null;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", display: "flex", fontFamily: FONT, fontSize: 150, color: bold ? C.accent : C.onStage, fontWeight: bold ? 600 : 400, letterSpacing: -2 }}>
      {text}
    </AbsoluteFill>
  );
};

/** Cold open. Ten silent seconds of the old way as fast one-word cards over a month ruler; then the voice: three lines, each its own beat. */
export const OpenScene: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useKitFrame();
  const p = prog(f, 4, 70, "outCubic");
  const v1 = T("v01"), v2 = T("v02"), v3 = T("v02b");
  const t1 = sec(v1.start - 0.15), t2 = sec(v2.start - 0.15), t3 = sec(v3.start - 0.15);
  const cards = ["Spreadsheets.", "Email chains.", "Sticky notes.", "Paper files.", "The 28th."];
  const rule = f < t1;
  const word = (line: typeof v3, w: string) => line.words.find((x) => x.w.toLowerCase().startsWith(w))?.s ?? line.start;
  const tri: [string, number][] = [["Hours.", word(v3, "hours")], ["Leave.", word(v3, "leave")], ["Salaries.", word(v3, "salaries")]];
  return (
    <Stage light={0.3}>
      {rule ? (
        <div style={{ position: "absolute", left: 160, top: 740, width: 1600, height: 80 }}>
          {Array.from({ length: 31 }, (_, d) => (
            <div key={d} style={{ position: "absolute", left: (1600 * d) / 30, top: 0, width: 2, height: d === 27 ? 70 : 34, background: d === 27 && p > 0.9 ? C.accent : C.stageLine, transform: `scaleY(${Math.min(1, p * 1.4)})`, transformOrigin: "top" }} />
          ))}
        </div>
      ) : null}
      {cards.map((t, i) => (
        <Card key={t} at={46 + i * 56} len={56} text={t} bold={i === 4} />
      ))}
      <TypeLine text={"Every month, a company\npays its *people*."} start={t1} mode="rise" sizePct={8} exit={{ at: t2 - 6, mode: "fade", durMs: 200 }} />
      <TypeLine text={"Why is it *this* number?"} start={sec(word(v2, "why") - 0.1)} mode="rise" sizePct={8} exit={{ at: t3 - 6, mode: "fade", durMs: 200 }} />
      {f >= t2 && f < t3 ? <TypeLine text={"The same *question*,\nevery month."} start={t2} mode="fade" sizePct={5} color={C.onStage2} style={{ top: 120, bottom: 760 }} /> : null}
      {tri.map(([t, s], i) => (
        <Card key={t} at={sec(s - 0.1)} len={i === 2 ? Math.max(1, dur - sec(s - 0.1)) : sec(tri[i + 1][1] - s)} text={t} bold={i === 2} />
      ))}
    </Stage>
  );
};

const Mark: React.FC<{ width: number; x: number; y: number; start: number }> = ({ width, x, y, start }) => {
  const f = useKitFrame();
  const p = prog(f, start, 22, "out");
  return <Img src={staticFile("brand/mubinflow-wordmark-white.svg")} style={{ position: "absolute", left: x - width / 2, top: y + (1 - p) * 24, width, opacity: p }} />;
};

export const RevealScene: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useKitFrame();
  const rise = prog(f, 36, 40, "out");
  return (
    <Stage light={0.9}>
      <Mark width={760} x={960} y={110} start={8} />
      <TypeLine text={"HR, payroll and finance.\nOne *system*."} start={34} mode="fade" sizePct={4.6} color={C.onStage2} style={{ top: 340, bottom: 640 }} />
      <ZoomWindow src="home" x={960} y={880 + (1 - rise) * 300} w={1280} h={600} f0={[0.0, 0.0]} f1={[0.0, 0.04]} z0={1.0} z1={1.1} start={20} dur={dur} bar elevation={1} />
      <div style={{ position: "absolute", left: 56, top: 38, fontFamily: FONT, fontSize: 22, color: C.onStage2 }}>Sample data · Zarqan Demo Bank</div>
    </Stage>
  );
};

export const ArabicScene: React.FC<{ dur: number }> = ({ dur }) => (
  <Intro kind="mask">
    <Stage light={0.6}>
      <ZoomWindow src="ar-payrun" x={700} y={440} w={1180} h={700} f0={[0.3, 0.1]} f1={[0.3, 0.2]} z0={1.5} z1={1.7} start={0} dur={dur} bar elevation={0.8} />
      <DeviceFrame kind="phone" src="cap/phone-home.png" srcAspect={844 / 390} width={380} x={1540} y={520} elevation={0.9} />
      <TypeLine text={"Arabic and *English*"} start={10} mode="rise" sizePct={5.4} style={{ top: 850, bottom: 150 }} />
      <Ribbon index={15} />
      <SampleTag />
    </Stage>
  </Intro>
);

/** Close: the recap line, then the wordmark, then the one line. Times are relative to the scene's start (first line start minus lead). */
export const CloseScene: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useKitFrame();
  const base = cutsOf("close").start;
  const rel = (id: string) => sec(T(id).start - base) + OVERLAP;
  const tg = rel("v22");
  return (
    <Stage light={0.7}>
      <TypeLine text={"Any figure can be *questioned*.\nAny change can be *traced*."} start={rel("v20b") - 4} mode="fade" sizePct={5.4} exit={{ at: rel("v21") - 12, mode: "fade", durMs: 300 }} />
      <Mark width={760} x={960} y={200} start={rel("v21") - 6} />
      <TypeLine text={"Figures you can *question*,\nand a trail you can *check*."} start={tg - 4} mode="rise" sizePct={5.6} style={{ top: 430, bottom: 200 }} />
      <div style={{ position: "absolute", left: 560, top: 880, width: 800, height: 40, opacity: f > tg ? 1 : 0 }}>
        {Array.from({ length: 31 }, (_, d) => (
          <div key={d} style={{ position: "absolute", left: (800 * d) / 30, top: 0, width: 2, height: d === 27 ? 40 : 18, background: d === 27 && f > tg + 40 ? C.accent : C.stageLine }} />
        ))}
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1, height: 1 }} data-dur={dur} />
    </Stage>
  );
};
