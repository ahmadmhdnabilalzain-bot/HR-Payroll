import { PayMonth } from "./b-PayMonth";
import { Payslip } from "./b-Payslip";

/** `#/entities/pay` (the month) and `#/entities/pay/<personId>` (the
 * payslip). Money seats post and set pay; others read. */
export function GroupPay(p: { person?: string | undefined }) {
  return p.person === undefined ? <PayMonth /> : <Payslip id={p.person} />;
}
