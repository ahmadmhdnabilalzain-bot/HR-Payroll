import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import type { DeskCtx } from "../ctx";
import type { Absence } from "./model";

/**
 * The cover brief for one absence: what the person leaves open, who is
 * proposed to hold each task, and when they are back. Names and task
 * titles only; no pay, no leave reason. The PDF, CSV and Excel files
 * read the same rows.
 */
export function briefDoc(c: DeskCtx, a: Absence): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  const rows = a.tasks.filter((t) => !t.waived).map((t) => [
    t.task.title, d(t.task.dueDate),
    t.when === "before" ? "Before they go" : "While away",
    t.backupId === null ? "No one free" : c.name(t.backupId),
    t.bookedTaskId !== null ? "Cover booked" : "Proposed"]);
  return { kind: "report",
    title: `Cover brief: ${c.name(a.employeeId)}`,
    subtitle: `Away ${d(a.from)} to ${d(a.to)}, back ${d(a.backOn)}`,
    meta: [["As at", d(c.asOf)], ["Leave", a.state === "booked"
      ? "Booked" : "Waiting for a decision"],
    ["Open tasks", a.tasks.length]],
    sections: [
      { heading: "Tasks", table: { columns: ["Task", "Due", "When",
        "Proposed cover", "Status"], rows } },
      { heading: "About this brief", paragraphs: [
        "Proposals only. A person books the cover; nothing changes the " +
          "task or who owns it. Approvals the person holds are covered " +
          "by the delegates in the who-signs table, not by this list."] }],
    landscape: true };
}
