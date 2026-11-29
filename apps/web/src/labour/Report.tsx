import { ReportPage } from "../ui/templates";
import { useLabour } from "./act";
import { crewsOf, tradesOf } from "./model";

/**
 * `#/labour/report`: for each crew, how many people and how many papers
 * are ended, ending or not yet booked for renewal; a note names the
 * trades only one person holds. HR and the General manager only.
 */
export function Report() {
  const { src, today } = useLabour();
  const crews = crewsOf(src);
  const single = tradesOf(src).filter((r) => r.people.length === 1)
    .map((r) => r.trade.name);
  const count = (c: ReturnType<typeof crewsOf>[number],
    st: "expired" | "ending"): number => c.members.flatMap((m) =>
    m.papers).filter((p) => p.state === st).length;
  return (
    <ReportPage title="Crews report" period={`As of ${today}`}
      columns={[{ label: "Crew" }, { label: "Site" },
        { label: "People", end: true }, { label: "Papers ended", end: true },
        { label: "Papers ending", end: true },
        { label: "Not booked", end: true }]}
      rows={crews.map((c) => [c.name, c.site, c.members.length,
        count(c, "expired"), count(c, "ending"), c.toBook.length])}
      note={single.length === 0
        ? "Every trade with a person is held by more than one."
        : `Held by one person only: ${single.join(", ")}.`}
      csvName="crews-report"
      crumbs={[{ label: "Site crews", href: "#/labour/crews" }]} />
  );
}
