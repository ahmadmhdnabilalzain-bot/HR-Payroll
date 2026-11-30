import { Page } from "./Bits";
import type { Pur } from "./usePur";

export const ReceiptList = (_p: { pur: Pur }) => <Page title="ReceiptList" />;
export const ReceiptForm = (_p: { pur: Pur; orderId: string }) => <Page title="ReceiptForm" />;
export const ReceiptPage = (_p: { pur: Pur; id: string }) => <Page title="ReceiptPage" />;
