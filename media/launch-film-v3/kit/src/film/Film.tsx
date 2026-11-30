import React from "react";
import { Sequence } from "remotion";
import { Dither, FrameShift } from "../kit";
import { ArabicScene, CloseScene, MODULE_SCENES, ModuleScene, OpenScene, RevealScene } from "./scenes";
import vo from "./vo.json";
import order from "./order.json";

export const FPS = 30;
export const LEAD = 0.6; // a scene starts this long before its first voiced line
export const OVERLAP = 10; // frames a scene starts under the previous one (its intro covers it)

export type SceneSpan = { id: string; from: number; dur: number };

/** Scene ids in film order and the vo scene each follows. */
export const ORDER: string[] = order.map((o) => o.id);

export const spans = (): SceneSpan[] => {
  const first: Record<string, number> = {};
  for (const l of vo.lines) if (first[l.scene] === undefined) first[l.scene] = l.start;
  const starts = ORDER.map((id, i) => (i === 0 ? 0 : Math.round((first[id] - LEAD) * FPS)));
  const total = Math.round(vo.total * FPS);
  return ORDER.map((id, i) => ({ id, from: starts[i], dur: (i + 1 < ORDER.length ? starts[i + 1] : total) - starts[i] }));
};

export const TOTAL_FRAMES = Math.round(vo.total * FPS);

export const Film: React.FC = () => {
  const sp = spans();
  return (
    <>
      {sp.map((s, i) => {
        const from = Math.max(0, s.from - (i === 0 ? 0 : OVERLAP));
        const dur = s.dur + (s.from - from);
        const def = MODULE_SCENES.find((m) => m.scene === s.id);
        // the scene's own clock starts at its intro frame (frame 0 of the intro is the first overlap frame)
        const body = def ? <ModuleScene def={def} dur={dur} /> : s.id === "open" ? <OpenScene dur={dur} /> : s.id === "reveal" ? <RevealScene dur={dur} /> : s.id === "arabic" ? <ArabicScene dur={dur} /> : <CloseScene dur={dur} />;
        return (
          <Sequence key={s.id} from={from} durationInFrames={dur} layout="none">
            <FrameShift by={0}>{body}</FrameShift>
          </Sequence>
        );
      })}
      <Dither />
    </>
  );
};
