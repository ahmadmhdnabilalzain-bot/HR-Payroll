import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** Motion steps in milliseconds: opacity and transform only. */
export const DURATION = { fast: 120, base: 180, slow: 240 } as const;

/** The duration to use: 0 when the person asked for reduced motion. */
export function motion(duration: number, reduced: boolean): number {
  if (reduced) return 0;
  return Math.min(240, Math.max(120, duration));
}

/** Follows the system "reduce motion" setting, live. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => { if (alive) setReduced(v); })
      .catch((e: unknown) => {
        console.warn("reduce-motion setting unreadable", e);
      });
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged", setReduced);
    return () => { alive = false; sub.remove(); };
  }, []);
  return reduced;
}
