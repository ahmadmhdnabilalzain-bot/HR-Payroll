import React, { createContext, useContext } from "react";
import { useCurrentFrame } from "remotion";
import timeline from "../timeline.json";
import { FPS, Tone, PAPER } from "../theme";

export type SceneInfo = { id: string; startFrame: number; frames: number; lines: { text: string; start: number; end: number; rel: number }[] };

export const scenes: Record<string, SceneInfo> = Object.fromEntries(
  (timeline as any).scenes.map((s: any) => [s.id, s]),
);

const Ctx = createContext<{ info: SceneInfo; tone: Tone }>({ info: scenes.S01, tone: PAPER });

export const SceneProvider: React.FC<{ id: string; tone: Tone; children: React.ReactNode }> = ({ id, tone, children }) => (
  <Ctx.Provider value={{ info: scenes[id], tone }}>{children}</Ctx.Provider>
);

export const useTone = () => useContext(Ctx).tone;

/** Frame of the start / end of a voiceover line, relative to the scene start. */
export function useCues() {
  const { info } = useContext(Ctx);
  const frame = useCurrentFrame();
  return {
    frame,
    frames: info.frames,
    start: (i: number) => Math.round(info.lines[i].rel * FPS),
    end: (i: number) => Math.round((info.lines[i].rel + (info.lines[i].end - info.lines[i].start)) * FPS),
    dur: (i: number) => Math.round((info.lines[i].end - info.lines[i].start) * FPS),
  };
}
