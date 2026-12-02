import type { ReactNode } from "react";
import { StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit";
import s from "./papers.module.css";
import type { Tone } from "./words";

/** The kit tone for each papers tone (the word stays the status). */
const KIT: Record<Tone, KitTone> = {
  warn: "attention", info: "info", ok: "positive", quiet: "neutral",
  danger: "critical",
};

/** Status as a word on a kit status chip (colour never alone). */
export function Status(p: { word: string; tone: Tone }) {
  return <StatusChip tone={KIT[p.tone]}>{p.word}</StatusChip>;
}

/** A name with a quiet second line (a person's role, a reason). */
export function Stack(p: { main: ReactNode; sub: ReactNode }) {
  return (
    <span>
      {p.main}
      <span className={s.sub}>{p.sub}</span>
    </span>
  );
}
