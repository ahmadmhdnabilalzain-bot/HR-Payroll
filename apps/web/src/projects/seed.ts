import type { SharedTask } from "../demo/tasks-state";
import type { Assignment, Phase, Project } from "./types";

/**
 * The fictional project work of the demo. Each client project is linked
 * to a project of the billing module (its hour entries are the actual
 * hours); the internal project has none. People are the demo company's
 * own, and the dates run to the demo's date (27 October 2026). Nothing
 * here feeds pay.
 */
export const PROJECTS: readonly Project[] = [
  { id: "pj-credit", name: { en: "Credit review pack",
    ar: "حزمة مراجعة الائتمان" }, clientId: "cl-gulf-harbour",
  ownerId: "emp-021", billingProjectId: "prj-credit-review",
  status: "active", start: "2026-09-01", end: "2026-12-18" },
  { id: "pj-treasury", name: { en: "Treasury process map",
    ar: "خريطة عمليات الخزينة" }, clientId: "cl-gulf-harbour",
  ownerId: "emp-011", billingProjectId: "prj-treasury-map",
  status: "active", start: "2026-09-01", end: "2026-11-27" },
  { id: "pj-payments", name: { en: "Payments reconciliation support",
    ar: "دعم مطابقة المدفوعات" }, clientId: "cl-al-noor",
  ownerId: "emp-016", billingProjectId: "prj-payments-recon",
  status: "active", start: "2026-09-01", end: "2026-12-11" },
  { id: "pj-systems", name: { en: "Systems migration support",
    ar: "دعم ترحيل الأنظمة" }, clientId: "cl-al-noor",
  ownerId: "emp-030", billingProjectId: "prj-systems-support",
  status: "active", start: "2026-09-01", end: "2026-12-18" },
  { id: "pj-policy", name: { en: "Credit policy refresh",
    ar: "تحديث سياسة الائتمان" }, clientId: null, ownerId: "emp-021",
  billingProjectId: null, status: "active", start: "2026-10-19",
  end: "2026-12-04" },
  { id: "pj-compliance", name: { en: "Compliance health check",
    ar: "فحص سلامة الالتزام" }, clientId: "cl-falcon-ridge",
  ownerId: "emp-024", billingProjectId: "prj-compliance-check",
  status: "on-hold", start: "2026-09-01", end: "2026-11-27" },
];

const ph = (n: string, projectId: string, en: string, ar: string,
  start: string, end: string): Phase => ({ id: `ph-${n}`, projectId,
  name: { en, ar }, start, end });

export const PHASES: readonly Phase[] = [
  ph("cr1", "pj-credit", "Discovery", "الاستكشاف", "2026-09-01",
    "2026-09-25"),
  ph("cr2", "pj-credit", "Analysis", "التحليل", "2026-09-28",
    "2026-11-13"),
  ph("cr3", "pj-credit", "Review and handover", "المراجعة والتسليم",
    "2026-11-16", "2026-12-18"),
  ph("tr1", "pj-treasury", "Interviews", "المقابلات", "2026-09-01",
    "2026-09-30"),
  ph("tr2", "pj-treasury", "Mapping", "رسم الخريطة", "2026-10-01",
    "2026-11-06"),
  ph("tr3", "pj-treasury", "Client sign-off", "موافقة العميل",
    "2026-11-09", "2026-11-27"),
  ph("pa1", "pj-payments", "Set-up", "التجهيز", "2026-09-01",
    "2026-09-30"),
  ph("pa2", "pj-payments", "Daily matching", "المطابقة اليومية",
    "2026-10-01", "2026-11-27"),
  ph("pa3", "pj-payments", "Handover", "التسليم", "2026-11-30",
    "2026-12-11"),
  ph("sy1", "pj-systems", "Plan", "التخطيط", "2026-09-01", "2026-09-30"),
  ph("sy2", "pj-systems", "Move", "النقل", "2026-10-01", "2026-11-30"),
  ph("sy3", "pj-systems", "Cut-over", "التحويل", "2026-12-01",
    "2026-12-18"),
  ph("po1", "pj-policy", "Review", "المراجعة", "2026-10-19",
    "2026-11-06"),
  ph("po2", "pj-policy", "Draft", "الصياغة", "2026-11-09", "2026-11-27"),
  ph("po3", "pj-policy", "Committee", "اللجنة", "2026-11-30",
    "2026-12-04"),
  ph("co1", "pj-compliance", "Scoping", "تحديد النطاق", "2026-09-01",
    "2026-09-30"),
  ph("co2", "pj-compliance", "Testing", "الفحص", "2026-10-01",
    "2026-11-13"),
  ph("co3", "pj-compliance", "Report", "التقرير", "2026-11-16",
    "2026-11-27"),
];

const as = (n: string, projectId: string, personId: string,
  hoursPerWeek: number, from?: string, to?: string): Assignment => {
  const p = PROJECTS.find((x) => x.id === projectId);
  return { id: `pa-${n}`, projectId, personId, hoursPerWeek,
    from: from ?? p?.start ?? "", to: to ?? p?.end ?? "" };
};

export const ASSIGNMENTS: readonly Assignment[] = [
  as("1", "pj-credit", "emp-021", 4),
  as("2", "pj-credit", "emp-022", 32),
  as("3", "pj-credit", "emp-023", 14),
  as("4", "pj-treasury", "emp-012", 10),
  as("5", "pj-treasury", "emp-013", 8),
  as("6", "pj-treasury", "emp-011", 2),
  as("7", "pj-payments", "emp-017", 36),
  as("8", "pj-payments", "emp-018", 16),
  as("9", "pj-payments", "emp-016", 3),
  as("10", "pj-systems", "emp-031", 18),
  as("11", "pj-systems", "emp-030", 2),
  as("12", "pj-policy", "emp-022", 12),
  as("13", "pj-policy", "emp-023", 10),
  as("14", "pj-policy", "emp-025", 6),
  as("15", "pj-policy", "emp-021", 2),
  as("16", "pj-compliance", "emp-024", 8),
  as("17", "pj-compliance", "emp-025", 8),
];

const tk = (n: string, projectId: string, title: string,
  assigneeId: string, dueDate: string, done: boolean): SharedTask => {
  const owner = PROJECTS.find((x) => x.id === projectId)?.ownerId ??
    assigneeId;
  return { id: `ptask-${n}`, title, assigneeId, assignerId: owner,
    dueDate, status: done ? "done" : "open",
    linkedTo: { type: "project", id: projectId }, createdBy: owner,
    createdOn: "2026-09-01", note: "" };
};

/** The project tasks of the demo, in the shape of the shared task list;
 * tasks made in the demo come from the store (`tasksMade`). */
export const TASKS: readonly SharedTask[] = [
  tk("1", "pj-credit", "Collect the client loan files", "emp-023",
    "2026-09-18", true),
  tk("2", "pj-credit", "Agree the scoring sheet", "emp-022",
    "2026-09-25", true),
  tk("3", "pj-credit", "Score the first 40 files", "emp-022",
    "2026-10-16", true),
  tk("4", "pj-credit", "Score the second 40 files", "emp-022",
    "2026-10-23", false),
  tk("5", "pj-credit", "Draft the findings note", "emp-021",
    "2026-11-06", false),
  tk("6", "pj-credit", "Client review meeting", "emp-021",
    "2026-11-27", false),
  tk("7", "pj-credit", "Final pack to the client", "emp-021",
    "2026-12-16", false),
  tk("8", "pj-treasury", "Interview the treasury team", "emp-012",
    "2026-09-25", true),
  tk("9", "pj-treasury", "Draw the current process", "emp-013",
    "2026-10-16", true),
  tk("10", "pj-treasury", "Mark the control gaps", "emp-013",
    "2026-10-30", false),
  tk("11", "pj-treasury", "Walk the map through with the client",
    "emp-012", "2026-11-12", false),
  tk("12", "pj-treasury", "Client sign-off", "emp-011", "2026-11-26",
    false),
  tk("13", "pj-payments", "Set up the matching sheet", "emp-017",
    "2026-09-15", true),
  tk("14", "pj-payments", "Train the new matcher", "emp-018",
    "2026-10-02", true),
  tk("15", "pj-payments", "Clear the August backlog", "emp-017",
    "2026-10-20", false),
  tk("16", "pj-payments", "Weekly exceptions report", "emp-018",
    "2026-10-30", false),
  tk("17", "pj-payments", "Write the handover guide", "emp-016",
    "2026-12-04", false),
  tk("18", "pj-systems", "Inventory the servers", "emp-031",
    "2026-09-20", true),
  tk("19", "pj-systems", "Move the test mailboxes", "emp-031",
    "2026-10-23", true),
  tk("20", "pj-systems", "Move the finance share", "emp-031",
    "2026-11-13", false),
  tk("21", "pj-systems", "Cut-over rehearsal", "emp-030", "2026-12-03",
    false),
  tk("22", "pj-policy", "List the policy gaps", "emp-022", "2026-10-30",
    false),
  tk("23", "pj-policy", "Draft the revised policy", "emp-023",
    "2026-11-20", false),
  tk("24", "pj-policy", "Policy committee paper", "emp-021",
    "2026-12-02", false),
  tk("25", "pj-compliance", "Agree the scope", "emp-024", "2026-09-18",
    true),
  tk("26", "pj-compliance", "Sample 25 accounts", "emp-025",
    "2026-10-23", false),
  tk("27", "pj-compliance", "Draft the report", "emp-024", "2026-11-20",
    false),
];
