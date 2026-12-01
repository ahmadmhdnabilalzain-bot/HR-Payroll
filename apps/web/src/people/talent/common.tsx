import type { ReactNode } from "react";
import { useGranted } from "../../nav/useGranted";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { visibleIds } from "../../demo/time-off";
import { StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit/tone";

export const talentHref = (...rest: string[]): string =>
  hrefOf("people", "talent", ...rest);

/** Skills and surveys: HR and the General manager. */
export function useSeesAll(): boolean {
  const { state } = useDemo();
  const granted = useGranted();
  return state.role === "hr" || state.role === "gm" || granted;
}

/** Training also opens for a manager, for their own team only. */
export function useMayTrain(): boolean {
  const { state } = useDemo();
  const granted = useGranted();
  return granted || state.role === "hr" || state.role === "gm" ||
    state.role === "manager";
}

/** The people whose training the role sees: everyone, or the team. */
export function useScope(): (employeeId: string) => boolean {
  const { data, state } = useDemo();
  if (state.role === "hr" || state.role === "gm") return () => true;
  const ids = new Set(visibleIds(data, state));
  return (id) => ids.has(id);
}

/** The words' tones, as the kit's status chip tones. */
const CHIP: Record<"ok" | "warn" | "open" | "plain", KitTone> = {
  ok: "positive", warn: "attention", open: "info", plain: "neutral",
};

/** A status: an icon, the word and a tint (never colour alone). */
export function Chip(p: { tone: keyof typeof CHIP; children: ReactNode }) {
  return <StatusChip tone={CHIP[p.tone]}>{p.children}</StatusChip>;
}
