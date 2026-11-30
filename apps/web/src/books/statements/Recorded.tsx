import type { ReactNode } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import type { StatementsOutput } from "./events";

/**
 * Wraps a report page so that producing a file leaves an audit line:
 * the PDF button, Print, and the CSV and Excel items of the Download
 * menu are the template's own, so the tap is read on the way down. A
 * disabled item (amounts hidden) makes no file and no entry.
 */
export function Recorded(p: { onOutput(o: StatementsOutput): void;
  children: ReactNode }) {
  const { t } = useLocale();
  return (
    <div onClickCapture={(e) => {
      const btn = (e.target as Element).closest("button");
      if (btn === null || btn.disabled) return;
      if (btn.closest("[data-pdf]") !== null) {
        p.onOutput("pdf");
        return;
      }
      const menu = btn.closest("[data-download]");
      if (menu !== null && btn.getAttribute("role") === "menuitem") {
        const all = [...menu.querySelectorAll("[role=menuitem]")];
        p.onOutput(all.indexOf(btn) === 0 ? "csv" : "xlsx");
        return;
      }
      if (btn.textContent?.trim() === t("tpl.print")) p.onOutput("print");
    }}>{p.children}</div>
  );
}
