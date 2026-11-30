import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, FONT, MaskWipe, PushSlide, ShutterBlur, Stage, TypeLine, WhipPan } from "./kit";

/** Test compositions for code paths the reel does not show: every TypeLine mode on one screen, and vertical MaskWipe. */
export const TypeModes: React.FC = () => {
  const rows: { mode: "rise" | "fade" | "append" | "mask" | "scale" | "type"; y: number }[] = [
    { mode: "rise", y: -400 },
    { mode: "fade", y: -240 },
    { mode: "append", y: -80 },
    { mode: "mask", y: 80 },
    { mode: "scale", y: 240 },
    { mode: "type", y: 400 },
  ];
  return (
    <Stage>
      {rows.map((r) => (
        <TypeLine key={r.mode} text={`${r.mode}: Every *_number_* shows its source.`} mode={r.mode} start={4} sizePct={4.5} align="left" style={{ left: 160, width: 1500, top: r.y }} underline={{ travel: false }} />
      ))}
    </Stage>
  );
};

export const MaskUpTest: React.FC = () => (
  <MaskWipe
    dur={20}
    direction="up"
    a={<AbsoluteFill style={{ background: C.stage, color: C.onStage, fontFamily: FONT, fontSize: 90, alignItems: "center", justifyContent: "center", display: "flex" }}>A</AbsoluteFill>}
    b={<AbsoluteFill style={{ background: C.paper, color: C.ink, fontFamily: FONT, fontSize: 90, alignItems: "center", justifyContent: "center", display: "flex" }}>B</AbsoluteFill>}
  />
);

/** Ground-level probe: the same Stage plain, inside a transformed wrapper, with a box-shadowed sibling, and inside PushSlide at its last frame. */
export const GroundTest: React.FC = () => {
  const f = useCurrentFrame();
  const S = <Stage light={0.5} />;
  if (f === 0) return S;
  if (f === 1) return <AbsoluteFill style={{ transform: "translate(0px,0px) scale(1)" }}>{S}</AbsoluteFill>;
  if (f === 2)
    return (
      <AbsoluteFill>
        <AbsoluteFill>{S}</AbsoluteFill>
        <AbsoluteFill style={{ boxShadow: "0 0 80px rgba(0,0,0,0.25)" }}>{S}</AbsoluteFill>
      </AbsoluteFill>
    );
  if (f === 3) return <PushSlide a={S} b={S} dur={4} direction="left" shutter={0} />;
  if (f === 4) return <ShutterBlur samples={16} shutter={0.5}>{S}</ShutterBlur>;
  if (f === 5) return <ShutterBlur samples={8} shutter={0.5}>{S}</ShutterBlur>;
  if (f === 6) return <ShutterBlur samples={4} shutter={0.5}>{S}</ShutterBlur>;
  if (f === 7) return <WhipPan a={S} b={S} dur={8} />;
  if (f === 8) return <WhipPan a={S} b={S} dur={8} smooth={false} />;
  if (f === 9) return <WhipPan a={S} b={S} dur={8} samples={6} />;
  return <PushSlide a={S} b={S} dur={8} direction="left" shutter={0} />;
};
