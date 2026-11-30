import { Page } from "./Bits";
import type { Mfg } from "./useMfg";

/** Stub until its fork writes it. */
export function RoutingsPage(p: { st: Mfg; rest: string[] }) {
  return <Page title={p.st.say("tab.home")}><p /></Page>;
}
