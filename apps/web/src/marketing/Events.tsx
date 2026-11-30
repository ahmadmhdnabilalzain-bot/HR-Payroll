import { Page, Tabs } from "./bits";
import type { Mkt } from "./useMarketing";

/** Placeholder replaced by the screen build. */
export function Events(p: { mkt: Mkt; rest: string[] }) {
  return (
    <Page title={p.mkt.say("core.tab.events")}>
      <Tabs at="events" />
    </Page>
  );
}
