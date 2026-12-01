import React from "react";
import vo from "./reel1/vo.json";
import { Figure, Foot, Mark, Plane, Reel, Say, Shot, R30 } from "./kit";

/* Reel 1. MubinFlow - HR and Payroll. Beat sheet: media/launch-film-v3/reelsA/reel1/beats.md.
 * Every shot starts 0.45 s before the word it shows, so its transition has finished when the word is spoken. */
const L = (vo as any).lines as { id: string; start: number; end: number; words: { w: string; s: number }[] }[];
const W = (line: string, w?: string) => { const l = L.find((x) => x.id === line)!; const k = w ? l.words.find((x) => x.w.toLowerCase().startsWith(w)) : undefined; return (k ?? l.words[0]).s; };
const at = (line: string, w?: string, lead = 0.45) => Math.round((W(line, w) - lead) * R30);
export const R1_STING = Math.round((W("end") - 0.34) * R30), R1_FRAMES = R1_STING + 150;
export const R1_SHOTS: Shot[] = [
  { at: 0, fx: "none", el: (len) => <Foot file="F05a_take1" from={24} len={len} fx={0.52}><Say kicker="Payroll" lines={["Every month,", "one figure."]} hot={1} /></Foot> },
  { at: at("h2"), fx: "iris", el: (len) => <Foot file="F05c_take1" from={20} len={len} fx={0.3} dark={0.34}><Say lines={["Someone", "signs it."]} /></Foot> },
  { at: at("w"), fx: "fade", el: () => <Mark /> },
  { at: at("a1"), fx: "up", el: (len) => <Plane len={len} src="m-people" region={[0, 425, 430, 440]} kicker="People" head={["One record", "for every employee."]} bg="F10b_take2" bgFrom={20} fx={0.45} side={1} /> },
  { at: at("a1", "contracts"), fx: "left", el: (len) => <Plane len={len} src="m-person" region={[0, 136, 430, 350]} kicker="Employee record" head={["Contracts.", "Documents. Visas."]} side={-1} /> },
  { at: at("a2"), fx: "scale", el: (len) => <Plane len={len} src="m-expiring" region={[0, 142, 430, 360]} kicker="Documents and visas" head={["Flagged", "before they expire."]} mark={[10, 262, 410, 28]} bg="F14b_take1" bgFrom={20} side={1} /> },
  { at: at("a3"), fx: "right", el: (len) => <Plane len={len} src="m-timeoff" region={[0, 745, 430, 440]} kicker="Leave · Attendance" head={["Into the", "pay run."]} later={{ src: "m-attendance", at: W("a3", "attendance") - W("a3") + 0.5, region: [0, 142, 430, 440] }} bg="F17_take2" bgFrom={30} fx={0.78} side={-1} /> },
  { at: at("b1"), fx: "sweep", el: () => <Figure value="933,730.94" kicker="OCTOBER · NET PAY" sub="31 employees" /> },
  { at: at("b2"), fx: "push", el: (len) => <Plane len={len} src="m-fix" region={[0, 625, 430, 430]} kicker="Before sign-off" head={["Missing details,", "found."]} mark={[26, 714, 170, 28]} side={1} /> },
  { at: at("b3"), fx: "down", el: (len) => <Plane len={len} src="m-fraud" region={[0, 158, 430, 340]} kicker="Payroll checks" head={["A second look."]} side={-1} /> },
  { at: at("b3", "a"), fx: "focus", el: (len) => <Plane len={len} src="m-fraud" region={[0, 760, 430, 216]} kicker="Flagged for a person" head={["A bank account", "changed."]} bg="F05b_take2" bgFrom={30} fx={0.33} side={1} /> },
  { at: at("b4"), fx: "iris", el: (len) => <Foot file="F09_take2" from={30} len={len} fx={0.3}><Say lines={["Why this", "number?"]} hot={1} /></Foot> },
  { at: at("b4", "the"), fx: "left", el: (len) => <Plane len={len} src="m-why" region={[0, 370, 430, 480]} kicker="The working, on the page" head={["Gross.", "Deductions. Net."]} mark={[14, 806, 404, 42]} markAt={2.4} side={-1} /> },
  { at: at("b5"), fx: "up", el: (len) => <Plane len={len} src="m-cashflow" region={[0, 163, 430, 262]} kicker="Cash-flow forecast" head={["Does the account", "cover the run?"]} mark={[14, 203, 200, 26]} bg="F02c_take1" bgFrom={50} fx={0.6} side={1} /> },
  { at: at("b6"), fx: "right", el: (len) => <Plane len={len} src="m-L8-signed" region={[0, 316, 430, 556]} kicker="Sign-off" head={["Three names.", "Three steps."]} bg="F27_take2" bgFrom={20} fx={0.25} side={-1} /> },
  { at: at("b7"), fx: "scale", el: (len) => <Plane len={len} src="m-L10-journal-pr" region={[0, 136, 430, 360]} kicker="Journal PR-0001" head={["Posted to", "the ledger."]} side={1} /> },
  { at: at("b8"), fx: "push", el: (len) => <Plane len={len} src="m-L8b-file" region={[0, 458, 430, 212]} kicker="Salary file" head={["Ready for", "your bank."]} bg="F02a_take1" bgFrom={40} side={-1} /> },
  { at: at("c1"), fx: "focus", el: (len) => <Plane len={len} src="m-me" region={[0, 104, 430, 436]} kicker="On their" head={["Their own pay", "and leave."]} bg="F24a_take1" bgFrom={45} fx={0.42} side={1} /> },
];
export const Reel1: React.FC<{ audio?: boolean }> = ({ audio = true }) => <Reel shots={R1_SHOTS} stingAt={R1_STING} total={R1_FRAMES} mix="reelsA/reel1_mix.wav" audio={audio} />;
