import { createRectification } from "../otherpay/create";
import { setCorrectionPorts } from "./correction-ports";

/** Money owed to a person becomes a rectification Other payment. */
export function wireCorrectionPorts(): void {
  setCorrectionPorts({
    rectify: async (tx, deps, companyId, req) => {
      const id = await createRectification(tx, deps, companyId, {
        employeeId: req.employeeId, amountFils: req.amountFils,
        reason: req.reason, payRunId: req.payRunId, kind: "pay-error",
        preparedBy: req.preparedBy });
      return { status: "created", reference: id };
    },
  });
}
