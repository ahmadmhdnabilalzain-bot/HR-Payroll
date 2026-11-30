import { Page, Tabs } from "./Bits";
import type { Stock } from "./useStock";

/** STUB: its slice fills this in. */
export function ReservationsPage(p: { st: Stock; rest: string[] }) {
  return <Page title="Reservations"><Tabs at="" say={p.st.say} /></Page>;
}
