import { Page, Tabs } from "./Bits";
import type { Stock } from "./useStock";

/** STUB: its slice fills this in. */
export function VariancesPage(p: { st: Stock; rest: string[] }) {
  return <Page title="Count variances"><Tabs at="" say={p.st.say} /></Page>;
}
