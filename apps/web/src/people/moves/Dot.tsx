import type { ReactNode } from "react";
import { StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit/tone";
import type { Tone } from "./view";

const KIT: Record<Tone, KitTone> = { ok: "positive", warn: "attention",
  info: "info", neutral: "neutral" };

/**
 * Status is a word with its icon, never colour alone (Visual v2: a
 * kit StatusChip). The tone keeps its meaning: ok is positive, warn
 * is attention.
 */
export function Dot(p: { tone: Tone; children: ReactNode }) {
  return <StatusChip tone={KIT[p.tone]}>{p.children}</StatusChip>;
}
