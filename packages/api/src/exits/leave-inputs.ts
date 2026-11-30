import type { SettlementInputs } from "@payroll/contract";
import { leaveDaysShown, type LeaveShare } from "@payroll/engine";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";
import { leaveTypeKinds } from "../leave/payroll-kind";
import { serviceUnpaid, unusedLeaveOf } from "../payroll/run-load";
import type { SnapshotInputs } from "../payroll/run-types";

/** The leave inputs of a settlement, and where each came from. */
export interface LeaveInputs {
  unused: number | LeaveShare;
  unusedShown: number;
  unusedSource: "records" | "entered";
  unpaid: number;
  unpaidSource: "records" | "entered";
  /** The stored derivation, for the `leave.accrued` trace line. */
  derived: NonNullable<SnapshotInputs["unusedLeave"]> | null;
}

/**
 * The unused annual leave and the service unpaid leave, the way the pay
 * run takes them (LEDGER 24bg, 24bj): from the stored records when the
 * balance rules agree with the engine's reading (an exact share of a
 * day, never rounded); an entered value is used only where the records
 * give nothing, and an entered value that differs from the records is
 * refused (422 VALIDATION_FAILED, `...:differsFromRecords`). When
 * neither exists the answer is 422 SETTLEMENT_INPUT_REQUIRED, naming
 * the field. So the same leaver shows the same figure here and in the
 * run. Service unpaid leave: counted from the records when omitted;
 * an entered count still stands as it did before (a residual: the run
 * refuses a count that differs from its records, this route does not).
 */
export async function leaveInputsFor(tx: Db, companyId: string,
  p: { id: string; joiningDate: string; lastWorkingDate: string },
  entered: SettlementInputs): Promise<LeaveInputs> {
  const kinds = await leaveTypeKinds(tx, companyId);
  const share = await unusedLeaveOf(tx, companyId, p, kinds);
  const records = await serviceUnpaid(tx, companyId, p, kinds);
  const clash: string[] = [];
  const need: string[] = [];
  if (share !== null && entered.unusedLeaveDays !== undefined &&
    BigInt(entered.unusedLeaveDays) * BigInt(share.den) !==
      BigInt(share.num)) clash.push("unusedLeaveDays:differsFromRecords");
  if (share === null && entered.unusedLeaveDays === undefined) {
    need.push("unusedLeaveDays");
  }
  if (records === null && entered.serviceUnpaidLeaveDays === undefined) {
    need.push("serviceUnpaidLeaveDays");
  }
  if (clash.length > 0) {
    throw new ApiError("VALIDATION_FAILED", "An entered value differs " +
      "from the stored records", { fields: clash });
  }
  if (need.length > 0) {
    throw new ApiError("SETTLEMENT_INPUT_REQUIRED", undefined,
      { fields: need });
  }
  const unused = share === null ? entered.unusedLeaveDays! : {
    num: BigInt(share.num), den: BigInt(share.den) };
  return { unused, derived: share,
    unusedShown: share === null ? entered.unusedLeaveDays!
      : leaveDaysShown(unused as LeaveShare),
    unusedSource: share === null ? "entered" : "records",
    unpaid: entered.serviceUnpaidLeaveDays ?? records!,
    unpaidSource: entered.serviceUnpaidLeaveDays === undefined
      ? "records" : "entered" };
}
