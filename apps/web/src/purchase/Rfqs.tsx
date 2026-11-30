import { Page } from "./Bits";
import type { Pur } from "./usePur";

export const RfqList = (_p: { pur: Pur }) => <Page title="RfqList" />;
export const RfqForm = (_p: { pur: Pur; fromReq?: string }) => <Page title="RfqForm" />;
export const RfqPage = (_p: { pur: Pur; id: string }) => <Page title="RfqPage" />;
