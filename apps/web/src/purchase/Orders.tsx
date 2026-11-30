import { Page } from "./Bits";
import type { Pur } from "./usePur";

export const OrderList = (_p: { pur: Pur }) => <Page title="OrderList" />;
export const OrderForm = (_p: { pur: Pur; id: string; from?: string }) => <Page title="OrderForm" />;
export const OrderPage = (_p: { pur: Pur; id: string }) => <Page title="OrderPage" />;
