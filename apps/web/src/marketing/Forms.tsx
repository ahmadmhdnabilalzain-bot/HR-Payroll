import { Page, Tabs } from "./bits";
import type { Mkt } from "./useMarketing";

/** Placeholder replaced by the screen build. */
export function Forms(p: { mkt: Mkt; rest: string[] }) {
  return (
    <Page title={p.mkt.say("core.tab.forms")}>
      <Tabs at="forms" />
    </Page>
  );
}
