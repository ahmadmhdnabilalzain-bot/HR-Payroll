import { Page, Tabs } from "./Bits";
import type { Stock } from "./useStock";

/** STUB: its slice fills this in. */
export function TransfersPage(p: { st: Stock; rest: string[] }) {
  return <Page title="Transfers"><Tabs at="" say={p.st.say} /></Page>;
}
