import { parseHash, useRoute } from "../demo/route";
import { useDemo, type DemoState } from "../demo/state";
import { grantOpens } from "./registry";

/** True when a grant of the signed-in seat opens the page on screen. */
export function useGranted(): boolean {
  const { state } = useDemo();
  return grantOpens(state.seatGrants, useRoute());
}

/** The same, for a pure function: reads the page the address names. */
export const grantedNow = (s: Pick<DemoState, "seatGrants">): boolean =>
  grantOpens(s.seatGrants, parseHash(location.hash));
