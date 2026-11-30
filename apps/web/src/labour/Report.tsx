import { useLocale } from "../i18n/LocaleProvider";
import { ReportPage } from "../ui/templates";
import { useLabour } from "./act";
import { crewsOf, tradesOf } from "./model";

/**
 * `#/labour/report`: for each crew, how many people and how many papers
 * are ended, ending or not yet booked for renewal; a note names the
 * trades only one person holds. HR and the General manager only.
 */
export function Report() {
  const { t } = useLocale();
  const { src, today } = useLabour();
  const crews = crewsOf(src);
  const single = tradesOf(src).filter((r) => r.people.length === 1)
    .map((r) => r.trade.name);
  const count = (c: ReturnType<typeof crewsOf>[number],
    st: "expired" | "ending"): number => c.members.flatMap((m) =>
    m.papers).filter((p) => p.state === st).length;
  return (
    <ReportPage title={t("swRecon.reportTitle")}
      period={t("swRecon.reportAsOf", { date: today })}
      columns={[{ label: t("swRecon.labCrew") },
        { label: t("swRecon.reportSite") },
        { label: t("swRecon.labPeople"), end: true },
        { label: t("swRecon.reportEnded"), end: true },
        { label: t("swRecon.reportEnding"), end: true },
        { label: t("swRecon.reportNotBooked"), end: true }]}
      rows={crews.map((c) => [c.name, c.site, c.members.length,
        count(c, "expired"), count(c, "ending"), c.toBook.length])}
      note={single.length === 0
        ? t("swRecon.reportAllCovered")
        : t("swRecon.reportSingle", { list: single.join(", ") })}
      csvName="crews-report"
      crumbs={[{ label: t("swRecon.crewsTitle"), href: "#/labour/crews" }]} />
  );
}
