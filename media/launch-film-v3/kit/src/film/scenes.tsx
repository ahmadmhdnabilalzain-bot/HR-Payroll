import React from "react";
import { AbsoluteFill } from "remotion";
import { C, CameraPush, DeviceFrame, FONT, Stage, TypeLine, WordmarkSlideOut, lerp, prog, useKitFrame } from "../kit";
import { Ribbon, SampleTag, ZoomWindow } from "./parts";

type F = readonly [number, number];
type Win = { src: string; f0: F; f1?: F; z0?: number; z1?: number; start?: number; dur?: number };

export type ModuleDef = {
  scene: string; // vo scene id
  idx: number; // ribbon position
  layout: "full" | "splitR" | "splitL" | "paper" | "duo";
  title: string;
  kicker: string;
  main: Win;
  side?: Win;
  intro: "mask" | "push" | "rise" | "scale";
};

// Focus points are fractions of the 1440x900 capture. Zoom 1 shows the whole window width.
export const MODULE_SCENES: ModuleDef[] = [
  { scene: "people", idx: 0, layout: "splitR", intro: "push", kicker: "People", title: "One record\nper *person*",
    main: { src: "people", f0: [0.14, 0.08], f1: [0.14, 0.14], z0: 1.35, z1: 1.6 },
    side: { src: "person", f0: [0.13, 0.1], f1: [0.13, 0.2], z0: 1.6, z1: 1.9 } },
  { scene: "documents", idx: 1, layout: "paper", intro: "rise", kicker: "Documents and letters", title: "Letters that carry a *code*",
    main: { src: "letters", f0: [0.14, 0.1], f1: [0.14, 0.2], z0: 1.3, z1: 1.6 } },
  { scene: "leave", idx: 2, layout: "splitL", intro: "mask", kicker: "Leave and time", title: "Leave,\n*counted*",
    main: { src: "me-leave", f0: [0.14, 0.05], f1: [0.14, 0.15], z0: 1.5, z1: 1.8 } },
  { scene: "attendance", idx: 3, layout: "duo", intro: "push", kicker: "Attendance and shifts", title: "Clocks, rosters, *flags*",
    main: { src: "attendance", f0: [0.14, 0.08], f1: [0.14, 0.16], z0: 1.6, z1: 1.9 },
    side: { src: "shifts", f0: [0.14, 0.2], f1: [0.14, 0.3], z0: 1.6, z1: 1.9 } },
  { scene: "payroll", idx: 4, layout: "full", intro: "scale", kicker: "Payroll", title: "October, one *figure*",
    main: { src: "home", f0: [0.12, 0.38], f1: [0.12, 0.40], z0: 2.3, z1: 2.6 } },
  { scene: "explain", idx: 5, layout: "duo", intro: "mask", kicker: "Explain every figure", title: "Every figure has a *source*",
    main: { src: "why", f0: [0.64, 0.0], f1: [0.64, 0.12], z0: 2.4, z1: 2.4 },
    side: { src: "payslip", f0: [0.08, 0.1], f1: [0.08, 0.2], z0: 1.9, z1: 2.1 } },
  { scene: "wps", idx: 6, layout: "paper", intro: "rise", kicker: "Salary file checks", title: "Checked before it *leaves*",
    main: { src: "payrun-review", f0: [0.03, 0.22], f1: [0.03, 0.27], z0: 1.6, z1: 1.8 } },
  { scene: "signoff", idx: 7, layout: "duo", intro: "push", kicker: "Approvals and audit trail", title: "Signed, released, *traced*",
    main: { src: "payrun-approve", f0: [0.05, 0.1], f1: [0.05, 0.2], z0: 1.7, z1: 1.9 },
    side: { src: "audit-log", f0: [0.14, 0.1], f1: [0.14, 0.15], z0: 1.7, z1: 1.9 } },
  { scene: "ledger", idx: 8, layout: "splitR", intro: "scale", kicker: "Accounting inside the product", title: "The books,\n*inside*",
    main: { src: "ledger-journals", f0: [0.14, 0.35], f1: [0.14, 0.42], z0: 1.5, z1: 1.7 } },
  { scene: "expenses", idx: 9, layout: "duo", intro: "mask", kicker: "Expenses", title: "Expenses, same *path*",
    main: { src: "me-expenses", f0: [0.14, 0.1], f1: [0.14, 0.25], z0: 1.5, z1: 1.7 },
    side: { src: "payables", f0: [0.14, 0.4], f1: [0.14, 0.45], z0: 1.5, z1: 1.7 } },
  { scene: "hiring", idx: 10, layout: "splitL", intro: "rise", kicker: "Hiring", title: "Hiring starts as a *request*",
    main: { src: "hiring", f0: [0.14, 0.1], f1: [0.14, 0.2], z0: 1.5, z1: 1.8 } },
  { scene: "ops", idx: 11, layout: "full", intro: "push", kicker: "Operations and tasks", title: "Daily work, *owned*",
    main: { src: "tasks", f0: [0.14, 0.05], f1: [0.14, 0.12], z0: 1.3, z1: 1.5 } },
  { scene: "reports", idx: 12, layout: "paper", intro: "scale", kicker: "Reports and PDFs", title: "Reports with *sources*",
    main: { src: "rep-variance", f0: [0.14, 0.08], f1: [0.14, 0.2], z0: 1.4, z1: 1.7 } },
  { scene: "hide", idx: 13, layout: "duo", intro: "mask", kicker: "Hide amounts", title: "Hide every *amount*",
    main: { src: "home-hidden", f0: [0.12, 0.25], f1: [0.12, 0.3], z0: 2.1, z1: 2.3 },
    side: { src: "it-pay", f0: [0.14, 0.17], f1: [0.14, 0.2], z0: 2.2, z1: 2.4 } },
  { scene: "uae", idx: 14, layout: "duo", intro: "push", kicker: "The UAE workforce", title: "Emiratisation, *counted*",
    main: { src: "emirati", f0: [0.14, 0.08], f1: [0.14, 0.2], z0: 1.7, z1: 1.9 },
    side: { src: "pension", f0: [0.14, 0.1], f1: [0.14, 0.2], z0: 1.6, z1: 1.8 } },
];

const LAYOUT = {
  full: { main: { x: 960, y: 470, w: 1560, h: 700 }, side: { x: 1500, y: 640, w: 700, h: 400 }, title: { left: 160, width: 1600, top: 870, bottom: 150, align: "center" as const, size: 5.4 } },
  splitR: { main: { x: 1260, y: 480, w: 1100, h: 700 }, side: { x: 1560, y: 760, w: 620, h: 380 }, title: { left: 110, width: 600, top: 0, bottom: 0, align: "left" as const, size: 8 } },
  splitL: { main: { x: 660, y: 480, w: 1100, h: 700 }, side: { x: 1000, y: 760, w: 620, h: 380 }, title: { left: 1260, width: 560, top: 0, bottom: 0, align: "left" as const, size: 8 } },
  paper: { main: { x: 960, y: 560, w: 1500, h: 640 }, side: { x: 1500, y: 700, w: 700, h: 380 }, title: { left: 160, width: 1600, top: 40, bottom: 820, align: "center" as const, size: 6.2 } },
  duo: { main: { x: 640, y: 440, w: 1020, h: 680 }, side: { x: 1380, y: 540, w: 800, h: 560 }, title: { left: 160, width: 1600, top: 850, bottom: 150, align: "center" as const, size: 5.4 } },
};

const Intro: React.FC<{ kind: ModuleDef["intro"]; children: React.ReactNode }> = ({ kind, children }) => {
  const f = useKitFrame();
  const p = prog(f, 0, 12, "outCubic");
  let style: React.CSSProperties = {};
  if (kind === "push") style = { transform: `translateX(${(1 - p) * 1920}px)` };
  else if (kind === "rise") style = { transform: `translateY(${(1 - p) * 1080}px)` };
  else if (kind === "scale") style = { transform: `scale(${lerp(1.12, 1, p)})`, opacity: Math.min(1, p * 3) };
  else style = { clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` };
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
};

export const ModuleScene: React.FC<{ def: ModuleDef; dur: number }> = ({ def, dur }) => {
  const L = LAYOUT[def.layout];
  const paper = def.layout === "paper";
  const ink = paper ? C.ink : C.onStage;
  const mainDur = dur;
  const m = def.main;
  const s = def.side;
  const mainBox = L.main;
  return (
    <Intro kind={def.intro}>
      <Stage tone={paper ? "paper" : "stage"} light={0.55}>
        <ZoomWindow src={m.src} {...mainBox} f0={m.f0} f1={m.f1} z0={m.z0} z1={m.z1} start={0} dur={mainDur} bar elevation={paper ? 0.5 : 0.8} />
        {s ? (
          <ZoomWindow src={s.src} {...L.side} f0={s.f0} f1={s.f1} z0={s.z0} z1={s.z1} start={0} dur={mainDur} bar elevation={0.9} />
        ) : null}
        <div style={{ position: "absolute", left: def.layout === "splitL" ? 1260 : 120, top: def.layout === "splitR" || def.layout === "splitL" ? 330 : 46, fontFamily: FONT, fontSize: 26, color: paper ? C.ink3 : C.onStage2, letterSpacing: 0.3, display: def.layout === "paper" ? "none" : "block" }}>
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

const Card: React.FC<{ at: number; len: number; text: string; bold?: boolean }> = ({ at, len, text, bold }) => {
  const f = useKitFrame();
  if (f < at || f >= at + len) return null;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", display: "flex", fontFamily: FONT, fontSize: 150, color: bold ? C.accent : C.onStage, fontWeight: bold ? 600 : 400, letterSpacing: -2 }}>
      {text}
    </AbsoluteFill>
  );
};

/** Cold open: a month ruler, then fast one-word cards of the old way (no voice for the first ten seconds), then ink. */
export const OpenScene: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useKitFrame();
  const p = prog(f, 4, 70, "outCubic");
  const days = Array.from({ length: 31 }, (_, i) => i);
  const cards = ["Spreadsheets.", "Email chains.", "Sticky notes.", "Paper files.", "The 28th."];
  const rule = f > 40 && f < 215;
  return (
    <Stage light={0.3}>
      {rule ? (
        <div style={{ position: "absolute", left: 160, top: 740, width: 1600, height: 80 }}>
          {days.map((d) => (
            <div key={d} style={{ position: "absolute", left: (1600 * d) / 30, top: 0, width: 2, height: d === 27 ? 70 : 34, background: d === 27 && p > 0.9 ? C.accent : C.stageLine, transform: `scaleY(${Math.min(1, p * 1.4)})`, transformOrigin: "top" }} />
          ))}
        </div>
      ) : null}
      {cards.map((t, i) => (
        <Card key={t} at={46 + i * 34} len={34} text={t} bold={i === 4} />
      ))}
      <TypeLine text={"Every month, a company\npays its *people*."} start={Math.round(10 * 30)} mode="rise" sizePct={8} exit={{ at: 10 * 30 + 150, mode: "fade" }} />
      <TypeLine text={"Why is it *this* number?"} start={Math.round(13.6 * 30)} mode="rise" sizePct={8} />
    </Stage>
  );
};

export const RevealScene: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useKitFrame();
  const rise = prog(f, 36, 40, "out");
  return (
    <Stage light={0.9}>
      <div style={{ position: "absolute", left: 0, top: 40, width: 1920, height: 300 }}>
        <WordmarkSlideOut text="ubinFlow" start={8} sizePct={13} />
      </div>
      <TypeLine text={"HR, payroll and finance.\nOne *system*."} start={34} mode="fade" sizePct={4.6} color={C.onStage2} style={{ top: 340, bottom: 640 }} />
      <ZoomWindow src="home" x={960} y={880 + (1 - rise) * 300} w={1280} h={600} f0={[0.0, 0.0]} f1={[0.0, 0.04]} z0={1.0} z1={1.1} start={20} dur={dur} bar elevation={1} />
    </Stage>
  );
};

export const ArabicScene: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useKitFrame();
  return (
    <Intro kind="mask">
      <Stage light={0.6}>
        <ZoomWindow src="ar-payrun" x={700} y={440} w={1180} h={700} f0={[0.3, 0.1]} f1={[0.3, 0.2]} z0={1.5} z1={1.7} start={0} dur={dur} bar elevation={0.8} />
        <CameraPush ratePctPerSec={2} origin={[50, 50]}>
          <DeviceFrame kind="phone" src="cap/phone-home.png" srcAspect={844 / 390} width={380} x={1540} y={520} elevation={0.9} />
        </CameraPush>
        <TypeLine text={"Arabic and *English*"} start={10} mode="rise" sizePct={5.4} style={{ top: 850, bottom: 150 }} />
        <Ribbon index={15} />
        <SampleTag />
      </Stage>
    </Intro>
  );
};

export const CloseScene: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useKitFrame();
  const p = prog(f, 20, 60, "outCubic");
  return (
    <Stage light={0.7}>
      <div style={{ position: "absolute", left: 0, top: 150, width: 1920, height: 300 }}>
        <WordmarkSlideOut text="ubinFlow" start={6} sizePct={13} />
      </div>
      <TypeLine text={"Figures you can *question*,\nand a trail you can *check*."} start={34} mode="rise" sizePct={5.6} style={{ top: 420, bottom: 200 }} />
      <div style={{ position: "absolute", left: 560, top: 880, width: 800, height: 40 }}>
        {Array.from({ length: 31 }, (_, d) => (
          <div key={d} style={{ position: "absolute", left: (800 * d) / 30, top: 0, width: 2, height: d === 27 ? 40 : 18, background: d === 27 && p > 0.8 ? C.accent : C.stageLine, opacity: p }} />
        ))}
      </div>
    </Stage>
  );
};
