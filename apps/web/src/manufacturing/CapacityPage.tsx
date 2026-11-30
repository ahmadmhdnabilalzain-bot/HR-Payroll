import { Page } from "./Bits";
import type { Mfg } from "./useMfg";

/** Stub until its fork writes it. */
export function CapacityPage(p: { st: Mfg }) {
  return <Page title={p.st.say("tab.home")}><p /></Page>;
}
