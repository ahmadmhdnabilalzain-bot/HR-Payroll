import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import { totals, type Leaver } from "./model";
import { sayIn } from "./words";

/**
 * Each leaver's checklist as a report: the step, who owns it, its due
 * date and whether a person marked it. A name and a role only; no pay,
 * no account, no log content. Company systems only.
 */
export function ipleakDoc(list: readonly Leaver[], today: string): PdfDoc {
  const say = sayIn("en");
  const d = (iso: string): string => formatDate(iso, "en");
  const t = totals(list);
  return { kind: "report", landscape: true, title: say("page.title"),
    subtitle: `As of ${d(today)}`,
    meta: [["Leavers", t.leavers], ["Steps open", t.open],
      ["Steps past due", t.late]],
    sections: [
      ...list.map((x) => ({ heading: `${x.name}, ${x.role}`,
        paragraphs: [`Last working day ${d(x.lastDay)}.`],
        table: { columns: ["Step", "Due", "State"],
          rows: x.steps.map((y) => [y.system === null
            ? say(`step.${y.kind}`)
            : say(`step.${y.kind}`, { system: say(`sys.${y.system.id}`) }),
          d(y.due), y.done !== null ? `Done ${d(y.done.on)}`
            : y.viaAccess ? say("step.viaAccess") : y.late ? "Past due"
              : "Open"]) } })),
      { heading: "About this list", paragraphs: [say("warn"),
        say("basis")] }] };
}
