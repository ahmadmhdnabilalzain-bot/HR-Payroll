import { useState } from "react";
import b from "../ui/button.module.css";
import { LEVELS, isLevel, type Level, type Placement } from "./model";
import { boxWord, levelWord } from "./NineGrid";
import { fill, type Words } from "./words";
import s from "./review360.module.css";

const toLevel = (v: string): Level | null => isLevel(Number(v))
  ? (Number(v) as Level) : null;

/**
 * One person's placement: two labelled selects, Performance and
 * Potential, and a save. No dragging: the keyboard and a screen reader
 * work the same as a pointer. After the grid is signed off a reason is
 * required before the change can be saved.
 */
export function PlaceRow(p: { w: Words; name: string; hint: string;
  now: Placement | undefined; signed: boolean; may: boolean;
  onSave(perf: Level, pot: Level, reason: string): void }) {
  const { w } = p;
  const [perf, setPerf] = useState(String(p.now?.perf ?? ""));
  const [pot, setPot] = useState(String(p.now?.pot ?? ""));
  const [reason, setReason] = useState("");
  const a = toLevel(perf);
  const c = toLevel(pot);
  const same = p.now !== undefined && p.now.perf === a && p.now.pot === c;
  const ready = a !== null && c !== null && !same &&
    (!p.signed || reason.trim() !== "");
  const id = p.name.replace(/\W+/g, "-");
  const sel = (label: string, value: string,
    set: (v: string) => void) => (
    <label className={s.sel}>{label}
      <select value={value} disabled={!p.may}
        aria-label={`${label}: ${p.name}`}
        onChange={(e) => set(e.target.value)}>
        <option value="">{w.unplaced}</option>
        {LEVELS.map((n) => (
          <option key={n} value={n}>{levelWord(w, n)}</option>))}
      </select>
    </label>
  );
  return (
    <li className={`${s.place} ${s.row}`}>
      <span className={s.placeWho}>{p.name}
        <small>{p.hint}{p.now === undefined ? "" : `. ${fill(w.nowIn, {
          box: boxWord(w, p.now.pot, p.now.perf) })}`}</small></span>
      {sel(w.axisPerf, perf, setPerf)}
      {sel(w.axisPot, pot, setPot)}
      {p.may && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={!ready} aria-label={`${w.placeSave}: ${p.name}`}
          onClick={() => {
            if (a === null || c === null) return;
            p.onSave(a, c, reason.trim());
            setReason("");
          }}>{w.placeSave}</button>)}
      {p.may && p.signed && (
        <label className={s.placeReason} htmlFor={`pr-${id}`}>
          {w.reasonLabel}
          <input id={`pr-${id}`} type="text" value={reason}
            aria-label={`${w.reasonLabel}: ${p.name}`}
            onChange={(e) => setReason(e.target.value)} />
        </label>)}
    </li>
  );
}
