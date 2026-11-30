import { Page, Tabs } from "./Bits";
import type { Stock } from "./useStock";

/** STUB: its slice fills this in. */
export function ByPlacePage(p: { st: Stock; rest: string[] }) {
  return <Page title="By location"><Tabs at="" say={p.st.say} /></Page>;
}
