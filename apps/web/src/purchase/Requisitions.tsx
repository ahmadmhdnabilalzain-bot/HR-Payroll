import { Page } from "./Bits";
import type { Pur } from "./usePur";

export const ReqList = (p: { pur: Pur }) => <Page title="Requisitions" />;
export const ReqForm = (p: { pur: Pur; id: string }) =>
  <Page title="Requisition" />;
export const ReqPage = (p: { pur: Pur; id: string }) =>
  <Page title="Requisition" />;
