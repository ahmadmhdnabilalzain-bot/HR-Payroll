import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { Books, Breakdown, Chain, FileTravels, Figure, GapCloses, LineBorn, Phone, Question, Statement, Stations, Threads, Wordmark } from "./beats";
import { C, Card3D, Clip, FPS, Footage, Seal, Seq3D, cropStyle, pr, useL } from "./parts";
import cut from "./data/cutlist.json";
import cutReels from "./data/cut_reels.json";
import reelsData from "./data/reels.json";
import voReels from "./data/vo_reels.json";
import vo from "./data/vo.json";
import selects from "./data/selects.json";
import frames3d from "./data/frames3d.json";

type Beat = { n: number; start: number; len: number; tag: string; clips: { shot: string; take: number; file: string; tin: number; tout: number }[]; voice: string[] };
type Vo = { lines: { id: string; start: number; words: { w: string; s: number }[] }[] };
const fx = (shot: string, take: number) => (selects as { shot: string; take: number; tall_focus_x: number }[]).find((s) => s.shot === shot && s.take === take)?.tall_focus_x ?? 0.5;
export const clipsOf = (b: Beat): Clip[] => b.clips.map((c) => ({ file: c.file, tin: c.tin, tout: c.tout, fx: fx(c.shot, c.take), ...(c.shot === "F05c" ? { z: 1.42, wx: 0.08 } : {}) }));
/** seconds from the beat's start to a spoken word */
export const wAt = (v: Vo, start: number, id: string, i: number | string) => { const l = v.lines.find((x) => x.id === id); if (!l) return 0; const k = typeof i === "number" ? i : Math.max(0, l.words.findIndex((x) => x.w.toLowerCase().startsWith(i))); return l.words[Math.min(k, l.words.length - 1)].s - start; };
const F3 = frames3d as Record<string, number>;

/* ---- product-proof beats (regions are page px of the 1440-wide captures) */
const Sig: React.FC = () => {
  const { t } = useL();
  return (
    <Card3D src="L8-signed" region={[940, 372, 380, 174]} kicker="Payday" lines={["One signs off.", "Another releases."]} sub="Two people, every time." back={{ src: "v-payrun-sent-s2", region: [355, 306, 590, 278] }} wideW={760}
      under={<>
        <div style={{ position: "absolute", right: -70, bottom: -84, transform: `translateZ(90px) scale(${pr(t, 2.3, 0.35, "back") * (1.35 - 0.35 * pr(t, 2.3, 0.3))}) rotate(-9deg)`, opacity: t > 2.3 ? 1 : 0 }}><Seal size={210} /></div>
        <div style={{ position: "absolute", left: 30, bottom: -118, width: 430, height: 115, borderRadius: 16, backgroundColor: "#fff", boxShadow: "0 30px 70px rgba(0,0,0,0.55)", ...cropStyle("v-payrun-sent-s1", [962, 452, 300, 80], 430), opacity: pr(t, 3.6, 0.4), transform: `translateZ(40px) translateY(${(1 - pr(t, 3.6, 0.5, "soft")) * 30}px)` }} />
      </>}>
      {(m) => { const a = m(1030, 496), b = m(1284, 538); const p = pr(t, 1.0, 1.2, "io"); return <div style={{ position: "absolute", left: a.x + (b.x - a.x) * p, top: a.y, width: (b.x - a.x) * (1 - p), height: b.y - a.y, background: "#fff" }} />; }}
    </Card3D>
  );
};
const Answer: React.FC = () => {
  const { t } = useL();
  return (
    <Card3D src="home" region={[880, 296, 540, 330]} kicker="The question, answered" lines={["Why it is", "this number."]} sub="Lower than last month, and here is why." wideW={900}>
      {(m) => { const a = m(896, 470), b = m(1300, 506); return <div style={{ position: "absolute", left: a.x, top: b.y - 2, width: (b.x - a.x) * pr(t, 2.2, 0.7, "io"), height: 5, borderRadius: 3, background: C.warm }} />; }}
    </Card3D>
  );
};
export const beatEl = (b: Beat, v: Vo): React.ReactNode => {
  const L = b.len, w = (id: string, i: number | string) => wAt(v, b.start, id, i);
  switch (b.n) {
    case 1: return <Footage clips={clipsOf(b)} fadeIn={1.4} />;
    case 3: return <LineBorn clip={{ file: "F02c_take1.mp4", tin: 2.6, tout: 4.6, fx: fx("F02c", 1) }} len={L} />;
    case 4: return <Threads words={["Hours.", "Leave.", "Visas.", "Bank details."]} w={[w("a4", 0), w("a4", 1), w("a4", 2), w("a4", 3)]} len={L} />;
    case 6: return <Question w={w("a7", "why")} len={L} />;
    case 7: return <Seq3D file="a.mp4" frames={F3.a} len={L * FPS} zoom={1.02} />;
    case 8: return <Wordmark len={L} />;
    case 11: return <Card3D src="person-aisha" region={[250, 170, 640, 300]} kicker="People" lines={["One record", "for each person."]} wideW={900} />;
    case 13: return <Stations len={L} />;
    case 14: return <Card3D src="v-pro-case-s6" region={[250, 160, 820, 395]} kicker="PRO-0001" lines={["Nothing to chase."]} sub="The price, the sign-off, the payment and the invoice, together." wideW={900} />;
    case 16: return <Figure len={L} />;
    case 17: return <>
      <Sequence durationInFrames={90}><Card3D src="L1-fix" region={[110, 548, 770, 350]} kicker="Before anyone signs" lines={["What is missing", "is found first."]} wideW={900} /></Sequence>
      <Sequence from={90}><Card3D src="w8-intel-fraud" region={[258, 566, 640, 304]} kicker="Before the money moves" lines={["What needs a second", "look is shown."]} wideW={900} /></Sequence>
    </>;
    case 18: return <GapCloses len={L} />;
    case 20: return <Answer />;
    case 21: return <Sig />;
    case 22: return <FileTravels len={L} w={w("e8", "where")} />;
    case 23: return <Card3D src="v-payrun-sent-s2" region={[355, 306, 590, 200]} kicker="The salary file" lines={["Sent over the", "bank’s channel."]} sub="Where the bank’s channel is connected." wideW={900} />;
    case 25: return <Breakdown len={L} />;
    case 26: return <Card3D src="v-explain-gratuity-s4" region={[846, 762, 574, 120]} kicker="Every figure" lines={["Shows its working."]} sub="The rule, what went in, and where the rule comes from." wideW={900} />;
    case 28: return <Card3D src="L10-journal-pr" region={[240, 160, 600, 300]} kicker="Payroll, signed off" lines={["Your books", "follow."]} sub="Posted by itself, the moment it is signed off." wideW={900} />;
    case 29: return <Chain len={L * FPS} frames={F3.c} />;
    case 31: return <Phone len={L} />;
    case 32: return <Seq3D file="d.mp4" frames={F3.d} len={L * FPS} tallZoom={1.76} />;
    case 33: return <Wordmark end len={L} />;
    default: return <Footage clips={clipsOf(b)} />;
  }
};
export const BEATS = (cut as unknown as { beats: Beat[] }).beats;
export const MAIN_FRAMES = Math.round((cut as unknown as { total: number }).total * FPS);

/** The main film. Audio: voice, music and effects are separate files (stems). */
export const Main: React.FC<{ audio?: boolean }> = ({ audio = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#06080b" }}>
    {BEATS.map((b) => (
      <Sequence key={b.n} from={Math.round(b.start * FPS)} durationInFrames={Math.round(b.len * FPS)}>
        {beatEl(b, vo as unknown as Vo)}
      </Sequence>
    ))}
    {audio ? (<><Audio src={staticFile("main/vo_full.wav")} volume={1} /><Audio src={staticFile("main/music.wav")} volume={0.9} /><Audio src={staticFile("main/sfx.wav")} volume={0.8} /></>) : null}
  </AbsoluteFill>
);

/** The 60-second vertical edit: its own cut list and voice; music taken from the film's stem so the brand mark lands on the end card. */
export const REELS_BEATS = (cutReels as unknown as { beats: Beat[] }).beats;
export const REELS_FRAMES = Math.round((cutReels as unknown as { total: number }).total * FPS);
export const Reels: React.FC<{ audio?: boolean }> = ({ audio = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#06080b" }}>
    {REELS_BEATS.map((b) => (
      <Sequence key={b.start} from={Math.round(b.start * FPS)} durationInFrames={Math.round(b.len * FPS)}>
        {beatEl(b, voReels as unknown as Vo)}
      </Sequence>
    ))}
    {audio ? (<><Audio src={staticFile("main/vo_reels.wav")} volume={1} /><Audio src={staticFile("main/music.wav")} startFrom={Math.round(129.5 * FPS)} volume={(f) => 0.9 * Math.min(1, f / 24)} /></>) : null}
  </AbsoluteFill>
);

/* ---- the six module reels: data-driven (src/main/data/reels.json, written by ../../reels/build.py) */
type RBeat = { type: string; start: number; len: number; words?: string[]; seals?: number; value?: string; cents?: string; caption?: string; clips?: Beat["clips"]; text?: string; mark?: string; w?: number; src?: string; region?: [number, number, number, number]; kicker?: string; lines?: string[]; sub?: string; n?: number };
type Reel = { id: string; group: string; total: number; beats: RBeat[] };
export const REELS = reelsData as unknown as Reel[];
const rEl = (b: RBeat, group: string): React.ReactNode => {
  switch (b.type) {
    case "footage": return <Footage clips={(b.clips ?? []).map((c) => ({ file: c.file, tin: c.tin, tout: c.tout, fx: fx(c.shot, c.take) }))} />;
    case "question": return <Question w={b.w ?? 0.4} len={b.len} text={b.text} mark={b.mark} />;
    case "wordmark": return <Wordmark len={b.len} />;
    case "card": return <Card3D src={b.src!} region={b.region!} kicker={b.kicker} lines={b.lines ?? []} sub={b.sub} />;
    case "chain": return <Chain len={b.len * FPS} frames={F3.c} />;
    case "figure": return <Figure len={b.len} value={b.value} cents={b.cents} kicker={b.kicker} caption={b.caption} ruler={!b.value} />;
    case "stations": return <Stations len={b.len} words={b.words} kicker={b.kicker} seals={b.seals ?? 99} />;
    case "statement": return <Statement lines={b.lines ?? []} len={b.len} />;
    case "books": return <Books len={b.len} />;
    case "missing": return beatEl({ n: 17, start: 0, len: b.len, tag: "", clips: [], voice: [] }, { lines: [] });
    case "answer": return <Answer />;
    case "sig": return <Sig />;
    case "file": return <FileTravels len={b.len} w={b.w ?? 1} />;
    case "end": return <Wordmark end len={b.len} group={group} />;
    default: return null;
  }
};
export const ReelFilm: React.FC<{ id: string; audio?: boolean }> = ({ id, audio = true }) => {
  const r = REELS.find((x) => x.id === id)!;
  return (
    <AbsoluteFill style={{ backgroundColor: "#06080b" }}>
      {r.beats.map((b) => <Sequence key={b.start} from={Math.round(b.start * FPS)} durationInFrames={Math.round(b.len * FPS)}>{rEl(b, r.group)}</Sequence>)}
      {audio ? (<><Audio src={staticFile(`main/vo_${id}.wav`)} /><Audio src={staticFile("main/music.wav")} startFrom={Math.round((179.5 - (r.total - 8)) * FPS)} volume={(f) => 0.9 * Math.min(1, f / 24)} /></>) : null}
    </AbsoluteFill>
  );
};
