import { hrefOf } from "../../demo/route";
import { mayView, seatOfState } from "../../payables/access";
import type { PayablesSlice } from "../../payables/model";
import { billOf, world } from "../../payables/world";
import type { PayPort } from "../payport";
import { PayablePanel } from "./PayablePanel";
import { bankOfCase, payableOf } from "./links";

/**
 * The PRO desk's side of supplier payables (LEDGER 24df): it fills the
 * desk's payables port (pro/payport.ts). This folder is the whole money
 * half; a copy made without Finance deletes it and the desk runs on.
 */
const port: PayPort = {
  on: true,
  billState: (s, billId) => billOf(world(
    (s as unknown as PayablesSlice).payables), billId)?.state,
  payable: payableOf,
  bank: bankOfCase,
  mayFinance: (s) => mayView(seatOfState(s)),
  billsHref: (s, caseId) => hrefOf("payables", "bills",
    ...(s.proHandoffs[caseId] === undefined ? []
      : [s.proHandoffs[caseId]?.billId ?? ""])),
  Panel: PayablePanel,
};

export default port;
