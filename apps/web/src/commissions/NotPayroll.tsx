import { useSay } from "./words";
import s from "./commissions.module.css";

/** The label that goes on every commission screen: "Not a payroll". */
export function NotPayroll() {
  const say = useSay();
  return <span className={s.tag} data-state="not-payroll">
    {say("not.payroll")}</span>;
}
