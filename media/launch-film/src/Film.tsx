import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { INK, PAPER, Tone, easeInOut, prog } from "./theme";
import { SceneProvider, scenes, useTone } from "./lib/scene";
import { FONT } from "./theme";
import timeline from "./timeline.json";
import { S01, S02, S03, S04, S05 } from "./scenes/act1";
import { S06, S07, S08, S09, S10 } from "./scenes/act2";
import { S11, S12, S13, S14, S15 } from "./scenes/act3";
import { S16, S17 } from "./scenes/close";

export const OV = 14; // overlap frames for scene transitions

type Enter = "none" | "fade" | "wipe";
const ORDER: { id: string; C: React.FC; tone: Tone; enter: Enter }[] = [
  { id: "S01", C: S01, tone: INK, enter: "none" },
  { id: "S02", C: S02, tone: INK, enter: "fade" },
  { id: "S03", C: S03, tone: INK, enter: "fade" },
  { id: "S04", C: S04, tone: INK, enter: "fade" },
  { id: "S05", C: S05, tone: PAPER, enter: "wipe" },
  { id: "S06", C: S06, tone: PAPER, enter: "fade" },
  { id: "S07", C: S07, tone: PAPER, enter: "fade" },
  { id: "S08", C: S08, tone: PAPER, enter: "fade" },
  { id: "S09", C: S09, tone: PAPER, enter: "fade" },
  { id: "S10", C: S10, tone: INK, enter: "wipe" },
  { id: "S11", C: S11, tone: PAPER, enter: "wipe" },
  { id: "S12", C: S12, tone: PAPER, enter: "fade" },
  { id: "S13", C: S13, tone: PAPER, enter: "fade" },
  { id: "S14", C: S14, tone: PAPER, enter: "fade" },
  { id: "S15", C: S15, tone: PAPER, enter: "fade" },
  { id: "S16", C: S16, tone: INK, enter: "wipe" },
  { id: "S17", C: S17, tone: PAPER, enter: "wipe" },
];

const CHIP = new Set(["S06", "S07", "S08", "S09", "S11", "S12", "S13", "S14", "S15"]);
const Chip: React.FC = () => {
  const tone = useTone();
  return (
    <div style={{ position: "absolute", left: 40, bottom: 30, display: "flex", alignItems: "center", gap: 10, fontFamily: FONT, fontSize: 17, color: tone.ink3 }}>
      <span style={{ width: 9, height: 9, background: tone.warning }} />Fictional data. Every person and figure is made up.
    </div>
  );
};

const Enter: React.FC<{ kind: Enter; children: React.ReactNode }> = ({ kind, children }) => {
  const f = useCurrentFrame();
  if (kind === "none") return <>{children}</>;
  if (kind === "fade") return <AbsoluteFill style={{ opacity: prog(f, 0, OV, easeInOut) }}>{children}</AbsoluteFill>;
  const t = prog(f, 0, OV + 8, easeInOut);
  return (
    <AbsoluteFill style={{ clipPath: `inset(${(1 - t) * 100}% 0 0 0)` }}>
      <AbsoluteFill style={{ transform: `translateY(${(1 - t) * 60}px)` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Film: React.FC = () => (
  <AbsoluteFill style={{ background: INK.bg }}>
    {ORDER.map(({ id, C, tone, enter }, i) => {
      const s = scenes[id];
      const last = i === ORDER.length - 1;
      return (
        <Sequence key={id} from={s.startFrame} durationInFrames={s.frames + (last ? 0 : OV + 8)} layout="none">
          <SceneProvider id={id} tone={tone}>
            <Enter kind={enter}><C />{CHIP.has(id) && <Chip />}</Enter>
          </SceneProvider>
        </Sequence>
      );
    })}
  </AbsoluteFill>
);

export const TOTAL = (timeline as any).totalFrames as number;
