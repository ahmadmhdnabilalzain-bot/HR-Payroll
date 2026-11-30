import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { FONT, INK, PAPER, Tone } from "./theme";
import { SceneProvider, gStart, scenes, TOTAL as T } from "./lib/scene";
import { DarkBG, Hero, S01, S02, S03, S04, S05 } from "./scenes/open";
import { S06, S09 } from "./scenes/act2";
import { S11, S12, S13, S14, S15 } from "./scenes/act3";
import { S16, S17 } from "./scenes/close";

export const OV = 14;
const TAIL = 40; // a scene stays under the next one's reveal for this many frames
/** `to`: the scene whose end closes this Sequence (chains span several script scenes). */
const ORDER: { id: string; C: React.FC; tone: Tone; to?: string; extra?: number }[] = [
  { id: "S01", C: S01, tone: INK }, { id: "S02", C: S02, tone: INK }, { id: "S03", C: S03, tone: INK }, { id: "S04", C: S04, tone: INK },
  { id: "S05", C: S05, tone: PAPER },
  { id: "S06", C: S06, tone: PAPER, to: "S08", extra: 50 },
  { id: "S09", C: S09, tone: PAPER, to: "S10" },
  { id: "S11", C: S11, tone: PAPER }, { id: "S12", C: S12, tone: PAPER }, { id: "S13", C: S13, tone: PAPER }, { id: "S14", C: S14, tone: PAPER }, { id: "S15", C: S15, tone: PAPER },
  { id: "S16", C: S16, tone: INK }, { id: "S17", C: S17, tone: PAPER },
];

/** The product's own reminder: every person and figure is made up. On the product screens only. */
const Chip: React.FC = () => {
  const g = useCurrentFrame();
  const on = (g >= gStart("S06") + 60 && g < gStart("S10") + 20) || (g >= gStart("S11") + 10 && g < gStart("S16") - 4);
  if (!on) return null;
  return (
    <div style={{ position: "absolute", left: 40, bottom: 30, display: "flex", alignItems: "center", gap: 10, fontFamily: FONT, fontSize: 17, color: PAPER.ink3, mixBlendMode: "multiply" }}>
      <span style={{ width: 9, height: 9, background: PAPER.warning }} />Fictional data. Every person and figure is made up.
    </div>
  );
};

export const Film: React.FC = () => (
  <AbsoluteFill style={{ background: INK.bg }}>
    <DarkBG />
    <Hero layer="back" />
    {ORDER.map(({ id, C, tone, to, extra }, i) => {
      const s = scenes[id];
      const end = scenes[to ?? id];
      const last = i === ORDER.length - 1;
      const dur = end.startFrame + end.frames - s.startFrame + (last ? 0 : (extra ?? TAIL));
      return (
        <Sequence key={id} from={s.startFrame} durationInFrames={dur} layout="none">
          <SceneProvider id={id} tone={tone}><C /></SceneProvider>
        </Sequence>
      );
    })}
    <Hero layer="front" />
    <Chip />
  </AbsoluteFill>
);
export const TOTAL = T;
