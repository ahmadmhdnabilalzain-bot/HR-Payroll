import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { cropFile, Ask, Figure, Foot, FPS, Group, Plane, PlaneP, Preload, ShotDef, StingClip, STING_FRAMES, Timeline, Tr, Words } from "./engine";
import vo4 from "./Reel4/vo.json";
import { REEL4 } from "./reel4";

/* One reel = its voice timings + a list of beats. Every beat starts on a spoken line (0.14 s before its first word), so
 * the picture is cut to the words. The approved sting plays untouched for the last five seconds. */
export type Beat =
  | { line: string; tr: Tr; kind: "foot"; file: string; from?: number; fx?: number; y?: number; hot?: string; size?: number; z0?: number; z1?: number; dark?: number }
  | { line: string; tr: Tr; kind: "ask"; hot?: string; size?: number; kicker?: string }
  | ({ line: string; tr: Tr; kind: "plane" } & Omit<PlaneP, "len">)
  | { line: string; tr: Tr; kind: "figure"; whole: string; cents: string; kicker: string; sub?: string }
  | { line: string; tr: Tr; kind: "group" }
  | { line: string; tr: Tr; kind: "custom"; el: (len: number) => React.ReactNode };
const DATA: Record<string, { vo: any; beats: Beat[] }> = { Reel4: { vo: vo4, beats: REEL4 } };
export const reelFrames = (id: string) => DATA[id].vo.totalFrames as number;
export const cutsOf = (id: string) => { const { vo, beats } = DATA[id]; return beats.map((b, i) => (i === 0 ? 0 : Math.round((vo.lines.find((l: any) => l.id === b.line).start - 0.14) * FPS))); };
export const ReelB: React.FC<{ id: string }> = ({ id }) => {
  const { vo, beats } = DATA[id], cuts = cutsOf(id), sting = vo.stingFrame as number;
  const shots: ShotDef[] = beats.map((b, i) => ({
    cut: cuts[i], tr: b.tr, name: b.line,
    el: (len: number) => {
      switch (b.kind) {
        case "foot": return <Foot file={b.file} from={b.from} len={len} fx={b.fx} z0={b.z0} z1={b.z1} dark={b.dark}><Words line={b.line} y={b.y ?? 1150} size={b.size ?? 108} hot={b.hot} /></Foot>;
        case "ask": return <Ask line={b.line} hot={b.hot} size={b.size} kicker={b.kicker} />;
        case "plane": { const { line, tr, kind, ...p } = b; return <Plane {...p} len={len} />; }
        case "figure": return <Figure whole={b.whole} cents={b.cents} kicker={b.kicker} sub={b.sub} />;
        case "group": return <Group name={vo.group} len={len} />;
        default: return b.el(len);
      }
    },
  }));
  const caps = beats.flatMap((b) => (b.kind === "plane" ? [cropFile(b.src, b.region), ...(b.later ? [cropFile(b.later.src, b.later.region ?? b.region)] : [])] : []));
  return (
    <AbsoluteFill style={{ backgroundColor: "#07090d" }}>
      <Preload caps={[...new Set(caps)]} />
      <Sequence from={0} durationInFrames={sting} layout="none"><Timeline shots={shots} total={sting} vo={vo} /></Sequence>
      <Sequence from={sting} durationInFrames={STING_FRAMES}><StingClip /></Sequence>
    </AbsoluteFill>
  );
};
