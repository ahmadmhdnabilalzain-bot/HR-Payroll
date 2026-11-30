import type { LeaveUse } from "../../../demo/data/people-types";
import type { BuilderDataset, DataRow } from "../types";
import { col, peopleOf, w } from "./util";

/** Leave requests per person and type, with days. */
export const LEAVE_DATASET: BuilderDataset = {
  id: "leave",
  label: w("Leave taken and requested", "الإجازات المأخوذة والمطلوبة"),
  source: w("The leave requests on file, by type.",
    "طلبات الإجازة المسجلة، حسب النوع."),
  roles: ["hr", "gm"],
  grants: ["auditor_readonly", "chairman_readonly"],
  columns: [
    col("employee", "Employee", "الموظف", "text"),
    col("department", "Department", "القسم", "enum"),
    col("type", "Leave type", "نوع الإجازة", "enum"),
    col("start", "From", "من", "date"),
    col("end", "To", "إلى", "date"),
    col("days", "Days", "الأيام", "number"),
    col("status", "Status", "الحالة", "enum"),
  ],
  rows: (ctx) => {
    const p = ctx.data.people;
    const names = new Map(peopleOf(ctx).map((x) => [x.id, x]));
    const types = new Map(p.leaveTypes().map((t) => [t.id, t.name.en]));
    return p.leaveRequests().map((r): DataRow => {
      const who = names.get(r.employeeId);
      return { employee: who?.name.en ?? r.employeeId,
        department: who?.department.en ?? "",
        type: types.get(r.leaveTypeId) ?? r.leaveTypeId,
        start: r.startDate, end: r.endDate, days: r.halves / 2,
        status: r.status };
    });
  },
  explain: w(
    "One row per leave request. Days are half-days counted by the " +
    "engine, shown as days.",
    "صف لكل طلب إجازة. الأيام أنصاف أيام يحسبها المحرك وتُعرض أياماً."),
};

/** Annual leave balances, worked out by the engine from the requests. */
export const BALANCE_DATASET: BuilderDataset = {
  id: "leave-balances",
  label: w("Annual leave balances", "أرصدة الإجازة السنوية"),
  source: w("Annual leave accrued, taken and left, per person.",
    "الإجازة السنوية المستحقة والمأخوذة والمتبقية لكل شخص."),
  roles: ["hr", "gm"],
  grants: ["auditor_readonly", "chairman_readonly"],
  columns: [
    col("employee", "Employee", "الموظف", "text"),
    col("department", "Department", "القسم", "enum"),
    col("accrued", "Accrued days", "الأيام المستحقة", "number"),
    col("taken", "Taken days", "الأيام المأخوذة", "number"),
    col("pending", "Waiting days", "أيام قيد الانتظار", "number"),
    col("available", "Days left", "الأيام المتبقية", "number"),
  ],
  rows: (ctx) => {
    const p = ctx.data.people;
    const uses: LeaveUse[] = p.leaveRequests()
      .filter((r) => r.status !== "rejected").map((r) => ({
        employeeId: r.employeeId, leaveTypeId: r.leaveTypeId,
        startDate: r.startDate, halves: r.halves,
        state: r.status === "approved" ? "taken" : "pending" }));
    return peopleOf(ctx).flatMap((x): DataRow[] => {
      const b = p.annualBalance(x.id, uses);
      if (b === null) return [];
      return [{ employee: x.name.en, department: x.department.en,
        accrued: b.accruedHalves / 2, taken: b.takenHalves / 2,
        pending: b.pendingHalves / 2, available: b.availableDays }];
    });
  },
  explain: w(
    "Annual leave only, from the engine's balance for the demo year, " +
    "using the requests on file.",
    "الإجازة السنوية فقط، من رصيد المحرك للسنة التجريبية، " +
    "اعتماداً على الطلبات المسجلة."),
};
