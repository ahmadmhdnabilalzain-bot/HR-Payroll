import React, { createContext, useContext } from "react";
import { useCurrentFrame } from "remotion";
import timeline from "../timeline.json";
import { FPS, Tone, PAPER } from "../theme";

export type Word = { w: string; s: number; e: number };
export type LineInfo = { text: string; start: number; end: number; rel: number; grp?: number | null; words: Word[] };
export type SceneInfo = { id: string; start: number; startFrame: number; frames: number; lines: LineInfo[] };

export const scenes: Record<string, SceneInfo> = Object.fromEntries(
  (timeline as any).scenes.map((s: any) => [s.id, s]),
);
export const TOTAL = (timeline as any).totalFrames as number;

const Ctx = createContext<{ base: string; tone: Tone }>({ base: "S01", tone: PAPER });

/** `id` is the base scene of this Sequence; a chain Sequence reads other scenes with useCx(id). */
export const SceneProvider: React.FC<{ id: string; tone: Tone; children: React.ReactNode }> = ({ id, tone, children }) => (
  <Ctx.Provider value={{ base: id, tone }}>{children}</Ctx.Provider>
);

export const useTone = () => useContext(Ctx).tone;

/** Cues of scene `id` (default: the Sequence's own), in frames relative to that scene's start.
 *  `f` is the scene-local frame (negative before the scene starts, inside a chain). */
export function useCx(id?: string) {
  const { base } = useContext(Ctx);
  const sid = id ?? base;
  const info = scenes[sid];
  const frame = useCurrentFrame();
  const off = info.startFrame - scenes[base].startFrame;
  const L = info.lines;
  const rel = (i: number) => Math.round(L[i].rel * FPS);
  return {
    frame: frame - off, f: frame - off, off, frames: info.frames, id: sid,
    n: L.length,
    start: rel,
    dur: (i: number) => Math.round((L[i].end - L[i].start) * FPS),
    end: (i: number) => rel(i) + Math.round((L[i].end - L[i].start) * FPS),
    words: (i: number) => L[i].words.map((w) => ({ w: w.w, s: Math.round(w.s * FPS), e: Math.round(w.e * FPS) })),
    /** frame of word k of line i */
    wordAt: (i: number, k: number) => Math.round(L[i].words[Math.min(k, L[i].words.length - 1)].s * FPS),
  };
}
export const useCues = () => useCx();

/** Absolute (global) start frame of a scene, and of one of its lines / words. */
export const gStart = (id: string) => scenes[id].startFrame;
export const gLine = (id: string, i: number) => scenes[id].startFrame + Math.round(scenes[id].lines[i].rel * FPS);
export const gLineEnd = (id: string, i: number) => gLine(id, i) + Math.round((scenes[id].lines[i].end - scenes[id].lines[i].start) * FPS);
