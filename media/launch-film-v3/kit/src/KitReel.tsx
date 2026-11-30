import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import {
  C,
  CameraPush,
  CountUp,
  Dither,
  DepthShadow,
  DeviceFrame,
  DimCallout,
  Dip,
  Dissolve,
  DropFlash,
  FONT,
  FrameShift,
  LowerThird,
  MaskWipe,
  OccluderWipe,
  PaperScreen,
  PushSlide,
  ScaleThrough,
  ShapeWipe,
  ShareElementMorph,
  SliceReveal,
  Stage,
  TypeAppend,
  TypeLine,
  TypeSwap,
  WhipPan,
  WordmarkSlideOut,
  useKitFrame,
} from "./kit";

/**
 * KitReel: every kit component once, 20 s at 30 fps, MubinFlow placeholder content, no voice.
 * Scenes are pure functions of their own clock. Transitions are the joins between them.
 *
 *  scene  start  what it demonstrates                              join into the next scene
 *  S0       0    TypeLine rise + bold word + underline draw         ShapeWipe     (56, 9 f)
 *  S1      56    DeviceFrame browser, cursor, click, CameraPush     WhipPan       (140, 8 f)
 *  S2     140    DeviceFrame phone scroll, TypeAppend               DropFlash     (215, 7 f)
 *  S3     215    PaperScreen, CountUp, DepthShadow, LowerThird      MaskWipe      (290, 11 f)
 *  S4     290    TypeSwap                                           OccluderWipe  (350, 12 f)
 *  S5     350    tile on paper screen                               ShareElementMorph (410, 14 f)
 *  S6     410    browser + CameraPush + DimCallout                  ScaleThrough  (480, 10 f)
 *  S7     480    ledger screen + TypeLine fade                      PushSlide     (520, 12 f)
 *  S8     520    wordmark + SliceReveal                             Dip           (565, 18 f)
 *  S9     565    WordmarkSlideOut end card
 */
export const REEL_FRAMES = 600;

const S0: React.FC = () => (
  <Stage light={0.6}>
    <TypeLine text={"Every _number_ shows its\n*_source_*."} start={8} mode="rise" sizePct={9.5} staggerMs={90} underline={{ travel: true, delayMs: 100 }} />
  </Stage>
);

const S1: React.FC = () => (
  <Stage light={0.7}>
    <CameraPush ratePctPerSec={5} driftPctPerSec={[0.4, 0]}>
      <DeviceFrame
        kind="browser"
        src="capture-home.png"
        width={1320}
        x={960}
        y={560}
        cursor={[
          { f: 8, x: 0.2, y: 0.78 },
          { f: 66, x: 0.73, y: 0.46 },
        ]}
        clicks={[68]}
      />
    </CameraPush>
  </Stage>
);

const S2: React.FC = () => (
  <Stage light={0.5}>
    <DeviceFrame kind="phone" src="capture-phone.png" width={430} x={640} y={540} scroll={{ from: 0, to: 0.2, start: 6, dur: 60, ease: "inOut" }} elevation={0.7} />
    <TypeAppend text={"Payday lands on\nthe *28th*."} start={10} sizePct={8} staggerMs={100} style={{ left: 1000, width: 720 }} />
  </Stage>
);

const S3: React.FC = () => {
  const f = useKitFrame();
  const T0 = 44; // dissolve from the run screen to the ledger screen (UI state change inside one scene)
  const A = <PaperScreen variant="run" width={1100} x={960} y={520} countStart={5} />;
  const B = <PaperScreen variant="ledger" width={1100} x={960} y={520} countStart={0} />;
  return (
    <Stage light={0.4}>
      {f < T0 ? A : f < T0 + 8 ? (
        <FrameShift by={-T0}>
          <Dissolve dur={8} blurPx={0} a={<FrameShift by={T0}>{A}</FrameShift>} b={B} />
        </FrameShift>
      ) : (
        <FrameShift by={-T0}>{B}</FrameShift>
      )}
      <LowerThird name="Priya Nair" title="Payroll lead" start={22} x={300} y={870} width={620} />
    </Stage>
  );
};

const S4: React.FC = () => (
  <Stage light={0.5}>
    <TypeSwap prefix="One system for" words={["HR", "payroll", "finance"]} start={0} everyFrames={18} sizePct={9} />
  </Stage>
);

export const TILE = { x: 30, y: 50, w: 24, h: 18 };
const S5: React.FC = () => (
  <Stage light={0.45}>
    <PaperScreen variant="people" width={1100} x={960} y={520} countStart={0} />
    <TypeLine text="Everyone, in one place." mode="type" start={4} sizePct={4.2} align="left" style={{ left: 410, width: 1100, top: 840 }} color={C.onStage2} />
    <div style={{ position: "absolute", left: `${TILE.x}%`, top: `${TILE.y}%`, width: `${TILE.w}%`, height: `${TILE.h}%` }}>
      <DepthShadow elevation={0.8} radius={14} ground={false} style={{ width: "100%", height: "100%" }}>
        <div style={{ width: "100%", height: "100%", background: C.paper, border: `2px solid ${C.accent}`, borderRadius: 14, boxSizing: "border-box", padding: 20, fontFamily: FONT, color: C.ink }}>
          <div style={{ fontSize: 22, color: C.ink3 }}>Employees</div>
          <div style={{ fontSize: 76, lineHeight: 1.1 }}>
            <CountUp to={148} start={0} dur={10} decimals={0} />
          </div>
        </div>
      </DepthShadow>
    </div>
  </Stage>
);

const S6: React.FC = () => (
  <Stage light={0.6}>
    <DimCallout at={44} keys={["Ctrl", "K"]} label="Find a person, a run or a rule">
      <CameraPush ratePctPerSec={6} origin={[50, 45]}>
        <DeviceFrame kind="browser" src="capture-home.png" width={1240} x={960} y={540} scroll={{ from: 0, to: 0.0, start: 0, dur: 1 }} />
      </CameraPush>
    </DimCallout>
  </Stage>
);

const S7: React.FC = () => (
  <Stage light={0.4}>
    <PaperScreen variant="ledger" width={900} x={620} y={540} countStart={0} />
    <TypeLine text={"Five ledger lines tie\nto the *file*."} start={10} mode="fade" sizePct={6} align="left" style={{ left: 1130, width: 640 }} staggerMs={120} />
  </Stage>
);

const S8: React.FC = () => {
  const f = useKitFrame();
  void f;
  return (
    <Stage light={0.5}>
      <SliceReveal start={20} dur={8} stopAtPct={64} cropShiftPx={140}>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", display: "flex", fontFamily: FONT, fontWeight: 600, fontSize: 300, color: C.onStage, letterSpacing: "-0.03em" }}>MubinFlow</AbsoluteFill>
      </SliceReveal>
    </Stage>
  );
};

const S9: React.FC = () => (
  <Stage light={0.3}>
    <WordmarkSlideOut text="ubinFlow" start={6} />
  </Stage>
);

type Join = { at: number; dur: number; render: (a: React.ReactNode, b: React.ReactNode) => React.ReactNode };
const SCENES: React.FC[] = [S0, S1, S2, S3, S4, S5, S6, S7, S8, S9];
const JOINS: Join[] = [
  { at: 56, dur: 10, render: (a, b) => <ShapeWipe a={a} b={b} dur={10} origin={[30, 70]} /> },
  { at: 140, dur: 8, render: (a, b) => <WhipPan a={a} b={b} dur={8} direction="left" /> },
  { at: 215, dur: 12, render: (a, b) => <DropFlash a={a} b={b} dur={12} /> },
  { at: 290, dur: 11, render: (a, b) => <MaskWipe a={a} b={b} dur={11} direction="right" /> },
  { at: 350, dur: 12, render: (a, b) => <OccluderWipe a={a} b={b} dur={12} /> },
  { at: 410, dur: 14, render: (a, b) => <ShareElementMorph a={a} b={b} dur={14} rect={TILE} /> },
  { at: 480, dur: 10, render: (a, b) => <ScaleThrough a={a} b={b} dur={10} origin={[58, 42]} /> },
  { at: 520, dur: 12, render: (a, b) => <PushSlide a={a} b={b} dur={12} direction="left" /> },
  { at: 565, dur: 18, render: (a, b) => <Dip a={a} b={b} dur={18} /> },
];

export const KitReel: React.FC = () => {
  const out: React.ReactNode[] = [];
  // plain scene segments
  SCENES.forEach((Scene, k) => {
    const from = k === 0 ? 0 : JOINS[k - 1].at + JOINS[k - 1].dur;
    const to = k === SCENES.length - 1 ? REEL_FRAMES : JOINS[k].at;
    const shift = k === 0 ? 0 : JOINS[k - 1].dur;
    out.push(
      <Sequence key={`s${k}`} from={from} durationInFrames={to - from} layout="none">
        <FrameShift by={shift}>
          <AbsoluteFill>
            <Scene />
          </AbsoluteFill>
        </FrameShift>
      </Sequence>,
    );
  });
  // transition windows
  JOINS.forEach((j, k) => {
    const A = SCENES[k];
    const B = SCENES[k + 1];
    const aStart = k === 0 ? 0 : JOINS[k - 1].at;
    out.push(
      <Sequence key={`t${k}`} from={j.at} durationInFrames={j.dur} layout="none">
        <AbsoluteFill>
          {j.render(
            <FrameShift by={j.at - aStart}>
              <A />
            </FrameShift>,
            <B />,
          )}
        </AbsoluteFill>
      </Sequence>,
    );
  });
  return (
    <AbsoluteFill style={{ backgroundColor: C.stage }}>
      {out}
      <Dither />
    </AbsoluteFill>
  );
};
