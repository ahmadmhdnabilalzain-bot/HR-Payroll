import React from "react";
import { Sequence } from "remotion";
import { Dither } from "../kit";
import { ArabicScene, CloseScene, FPS, MODULE_SCENES, ModuleScene, OVERLAP, OpenScene, RevealScene, cutsOf } from "./scenes";
import vo from "./vo.json";
import order from "./order.json";

export { FPS };
export type SceneSpan = { id: string; from: number; dur: number; cuts: number[] };

/** Scene ids in film order (order.json), each starting at its first line minus the lead (cuts.json). */
export const ORDER: string[] = order.map((o) => o.id);
export const TOTAL_FRAMES = Math.round(vo.total * FPS);

export const spans = (): SceneSpan[] => {
  const starts = ORDER.map((id, i) => (i === 0 ? 0 : Math.round(cutsOf(id).start * FPS)));
  return ORDER.map((id, i) => {
    const from = starts[i];
    const dur = (i + 1 < ORDER.length ? starts[i + 1] : TOTAL_FRAMES) - from;
    const cuts = (i === 0 ? [] : cutsOf(id).cuts).map((c) => Math.round(c * FPS) - from + (i === 0 ? 0 : OVERLAP));
    return { id, from, dur, cuts };
  });
};

export const Film: React.FC = () => {
  const sp = spans();
  return (
    <>
      {sp.map((s, i) => {
        const from = i === 0 ? 0 : s.from - OVERLAP;
        const dur = s.dur + (s.from - from);
        const def = MODULE_SCENES.find((m) => m.scene === s.id);
        const body = def ? <ModuleScene def={def} dur={dur} cuts={s.cuts} /> : s.id === "open" ? <OpenScene dur={dur} /> : s.id === "reveal" ? <RevealScene dur={dur} /> : s.id === "arabic" ? <ArabicScene dur={dur} /> : <CloseScene dur={dur} />;
        return (
          <Sequence key={s.id} from={from} durationInFrames={dur} layout="none">
            {body}
          </Sequence>
        );
      })}
      <Dither />
    </>
  );
};
