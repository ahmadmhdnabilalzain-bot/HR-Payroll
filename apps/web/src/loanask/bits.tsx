import s from "../otherpay/otherpay.module.css";
import type { LoanState } from "./model";
import type { Say } from "./words";

export { Amt, AmountInput, Page, tryAmt } from "../leaveadv/bits";

export function Status(p: { state: LoanState; say: Say }) {
  return <span className={s.status} data-state={p.state}>
    {p.say(`st.${p.state}`)}</span>;
}
