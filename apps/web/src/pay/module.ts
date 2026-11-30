import { audit, defineModule, slice } from "../kernel/define";
import { payAudit } from "../payfx/audit";
import { payNotes as payFxNotes, payTasks } from "../payfx/decisions";
import { noticeNotes, noticeTasks } from "../payfx/notices";
import {
  PAY_INITIAL,
  type PayAction,
  type PaySlice,
  reducePay,
} from "./pay-state";
import { AREAS as PAY_AREAS } from "../nav/areas/pay";
import { payNotes } from "./notes";
import { loadPay } from "./load";
import { AREAS as PAYROLL_EXTRAS_AREAS } from "../nav/areas/payroll-extras";

declare module "../demo/state" {
  interface DemoState extends PaySlice {}
  interface ActionMap { pay: PayAction }
}

export default defineModule({
  id: "pay",
  slices: () => [
    slice<PayAction>({ id: "pay", initial: PAY_INITIAL,
      types: {
        "dues-set": true, "dues-undo": true, "fine-decide": true,
        "fine-undo": true, "pay-request": true, "pay-restore": true,
        "pay-withdraw": true, "pay-notice-send": true,
        "pay-notice-undo": true, "pay-notice-read": true,
      },
      reduce: reducePay }),
  ],
  audit: () => [audit<Exclude<PayAction,
    { type: `dues-${string}` }>>({ "pay-request": true,
    "pay-withdraw": true, "pay-restore": true, "fine-decide": true,
    "fine-undo": true, "pay-notice-send": true, "pay-notice-undo": true,
    "pay-notice-read": true },
  (a, c) => payAudit(a, c))],
  notes: () => [{ id: "pay", place: "main",
    provide: (d, s) => [...payFxNotes(d, s), ...noticeNotes(d, s),
      // payfx already tells the checker a request is waiting; keep only
      // the answer the maker hears from this provider.
      ...payNotes(d, s).filter((n) => !n.id.includes("pay-ask:"))] }],
  tasks: () => [{ id: "pay", provide: (d, s) => [...payTasks(d, s),
    ...noticeTasks(d, s)] }],
  areas: () => {
    // The pay records load beside the entry chunk, so the panel counts
    // that read them show once it is first opened. This used to run
    // when nav/areas/pay.ts loaded; here it runs when the areas are
    // first read, so a file that only needs the state does not start it.
    void loadPay();
    return [
      { group: "pay", areas: PAY_AREAS },
      { group: "payroll-extras", areas: PAYROLL_EXTRAS_AREAS },
    ];
  },
});
