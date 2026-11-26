import {
  LIABILITY_NOTE,
  type DatasetId,
  type DatasetInfo,
} from "@payroll/contract";

type Kind = DatasetInfo["columns"][number]["kind"];
const col = (id: string, label: string, kind: Kind = "text") =>
  ({ id, label, kind });

const PERSON = [col("employeeNumber", "Employee number"),
  col("employeeName", "Employee name")];

/** The columns and notes of each dataset (pure data). */
export const DATASET_INFO: Record<DatasetId, DatasetInfo> = {
  "payroll-register": { id: "payroll-register", label: "Payroll register",
    columns: [col("period", "Period"), ...PERSON,
      col("department", "Department"), col("runKind", "Run kind"),
      col("basic", "Basic", "money"), col("allowances", "Allowances",
        "money"), col("oneOffs", "One-off items", "money"),
      col("gross", "Gross", "money"), col("net", "Net", "money"),
      col("payslipStatus", "Payslip status")],
    notes: ["Approved regular and correction runs. A superseded payslip " +
      "was replaced by a correction."] },
  "payroll-cost-by-department": { id: "payroll-cost-by-department",
    label: "Payroll cost by department",
    columns: [col("period", "Period"), col("department", "Department"),
      col("headcount", "Headcount", "int"), col("gross", "Gross", "money"),
      col("net", "Net", "money"),
      col("employerContributions", "Employer contributions")],
    notes: ["Current payslips only. Employer contributions are not " +
      "computed."] },
  "payroll-variance": { id: "payroll-variance", label: "Payroll variance",
    columns: [col("period", "Period"), ...PERSON,
      col("previousGross", "Previous gross", "money"),
      col("gross", "Gross", "money"),
      col("difference", "Difference", "signed-money"),
      col("causes", "Causes")],
    notes: ["Against the month before. Causes are product checks, not " +
      "legal findings."] },
  "gratuity-liability": { id: "gratuity-liability",
    label: "Gratuity liability estimate",
    columns: [col("asOf", "As of", "date"), ...PERSON,
      col("joiningDate", "Joining date", "date"),
      col("basic", "Basic", "money"), col("gratuity", "Gratuity", "money"),
      col("status", "Status"), col("reason", "Reason")],
    notes: [LIABILITY_NOTE] },
  headcount: { id: "headcount", label: "Headcount",
    columns: [col("period", "Period"), col("department", "Department"),
      col("active", "Active", "int"), col("joiners", "Joiners", "int"),
      col("leavers", "Leavers", "int")], notes: [] },
  "audit-log": { id: "audit-log", label: "Audit log",
    columns: [col("seq", "Sequence", "int"), col("at", "At"),
      col("actorUserId", "Actor"), col("action", "Action"),
      col("entityType", "Entity type"), col("entityId", "Entity id")],
    notes: ["Event data is not included."] },
};
