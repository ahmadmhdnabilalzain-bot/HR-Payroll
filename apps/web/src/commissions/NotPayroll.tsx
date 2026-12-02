import { StatusChip } from "../ui/kit";
import { useSay } from "./words";

/** The label that goes on every commission screen: "Not a payroll". */
export function NotPayroll() {
  const say = useSay();
  return (
    <span data-state="not-payroll">
      <StatusChip tone="neutral" size="sm">{say("not.payroll")}</StatusChip>
    </span>
  );
}
