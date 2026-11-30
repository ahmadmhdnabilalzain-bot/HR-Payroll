import { useDemo } from "../../demo/state";
import { formatDayMonth } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import s from "./List.module.css";

/**
 * Where a section's figures come from and as of when: "From the
 * October pay run, checked 27 Oct". The date is the demo clock's
 * (the pay calendar's as-of day), never the machine's.
 */
export function Provenance(p: { source: string;
  verb?: "asOf" | "checked" }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const date = formatDayMonth(data.payCalendar().asOf, lang);
  return (
    <p className={s.prov} data-static="">
      {t(p.verb === "checked" ? "home.provChecked" : "home.provAsOf",
        { source: p.source, date })}
    </p>
  );
}
