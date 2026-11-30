import { Page, Tabs } from "./bits";
import type { Mkt } from "./useMarketing";

/** Placeholder replaced by the screen build. */
export function Templates(p: { mkt: Mkt; rest: string[] }) {
  return (
    <Page title={p.mkt.say("core.tab.templates")}>
      <Tabs at="templates" />
    </Page>
  );
}
