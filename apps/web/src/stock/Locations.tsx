import { Page, Tabs } from "./Bits";
import type { Stock } from "./useStock";

/** STUB: its slice fills this in. */
export function LocationsPage(p: { st: Stock; rest: string[] }) {
  return <Page title="Locations"><Tabs at="" say={p.st.say} /></Page>;
}
