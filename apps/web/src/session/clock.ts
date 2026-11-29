import { createContext, useContext } from "react";
import type { Clock } from "./machine";

/**
 * The page's clock for the reminder, provided by main.tsx (the one file
 * allowed to read the real time). With none provided (a test of some
 * other page) the reminder and the notice do nothing.
 */
export const SessionClockContext = createContext<Clock | null>(null);

export function useSessionClock(): Clock | null {
  return useContext(SessionClockContext);
}
