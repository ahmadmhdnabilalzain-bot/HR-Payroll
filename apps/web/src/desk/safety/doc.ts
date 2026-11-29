import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import { countWords, type Progress } from "./model";

/**
 * Who has confirmed which short training, by department, and the names
 * of those who have not. It is for HR and the General manager, who are
 * shown names anyway; a line manager gets counts on screen only, and
 * only for a team of five or more. A record of reading, not of
 * competence.
 */
export function confirmationsDoc(list: readonly Progress[], today: string)
  : PdfDoc {
  const rows = list.flatMap((p) => p.byDept.map((d) => [p.training.title,
    d.department, countWords(d.confirmed, d.total, false)]));
  const open = list.filter((p) => p.missing.length > 0);
  return { kind: "report", landscape: true,
    title: "Short safety trainings: confirmations",
    subtitle: `As at ${formatDate(today, "en")}`,
    meta: [["Trainings", list.length]],
    sections: [
      { heading: "By department", table: { columns: ["Training",
        "Department", "Confirmed"], rows } },
      { heading: "Not yet confirmed", table: { columns: ["Training",
        "People"], rows: open.map((p) => [p.training.title,
        p.missing.join(", ")]) } },
      { heading: "About this list", paragraphs: [
        "A confirmation records that a person read the company's own " +
          "short text and tapped to say so. It does not test or show " +
          "understanding, and it is not a certificate. The texts are " +
          "in English only; a translation needs a native review first."] },
    ] };
}
