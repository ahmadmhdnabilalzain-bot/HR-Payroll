import type { BuilderDataset } from "../types";
import { col, peopleOf, w } from "./util";

/** Document expiry dates: no document numbers ever. */
export const EXPIRY_DATASET: BuilderDataset = {
  id: "document-expiries",
  label: w("Document expiries", "انتهاء المستندات"),
  source: w("The expiry feed: passport, visa, Emirates ID, labour card.",
    "تغذية الانتهاء: جواز السفر والتأشيرة والهوية والبطاقة العمالية."),
  roles: ["hr", "gm"],
  grants: ["pro_coordinator", "compliance_officer", "auditor_readonly",
    "chairman_readonly"],
  columns: [
    col("holder", "Holder", "الحامل", "text"),
    col("department", "Department", "القسم", "enum"),
    col("kind", "Document", "المستند", "enum"),
    col("expires", "Expires on", "تاريخ الانتهاء", "date"),
    col("daysLeft", "Days left", "الأيام المتبقية", "number"),
    col("bucket", "Bucket", "الفئة", "enum"),
  ],
  rows: (ctx) => {
    const dept = new Map(peopleOf(ctx).map((x) =>
      [x.id, x.department.en]));
    return ctx.data.expiry.feed().map((r) => ({ holder: r.holderName,
      department: r.employeeId === null ? ""
        : dept.get(r.employeeId) ?? "",
      kind: r.display.kind, expires: r.expiresOn,
      daysLeft: r.daysLeft, bucket: r.bucket }));
  },
  explain: w(
    "One row per paper with an end date in the expiry feed. Document " +
    "numbers are not in the feed and not here.",
    "صف لكل وثيقة لها تاريخ انتهاء في تغذية الانتهاء. أرقام المستندات " +
    "ليست في التغذية ولا هنا."),
};
