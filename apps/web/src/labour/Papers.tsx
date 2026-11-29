import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { FilterList, StatusPill, type StatusTone } from "../ui/templates";
import { useAct, useLabour } from "./act";
import { papersDoc } from "./docs";
import { crewsFor, daysWord, PAPER_WORD, type Paper, type PaperState }
  from "./model";

const TONE: Record<PaperState, StatusTone> = {
  expired: "stop", ending: "warn", valid: "ok",
};

interface Row {
  key: string;
  crewId: string;
  crew: string;
  personId: string;
  name: string;
  paper: Paper;
}

/**
 * `#/labour/papers`: the papers of the people in the crews, the ones
 * ended or ending first. The end dates are the ones the company already
 * holds (its expiry records); a renewal is booked as a task for HR, one
 * paper at a time or one crew at a time on the crew's page. Nothing is
 * checked with an authority.
 */
export function Papers() {
  const { src, viewer, today } = useLabour();
  const act = useAct();
  const order: Record<PaperState, number> = { expired: 0, ending: 1,
    valid: 2 };
  const rows: Row[] = crewsFor(src, viewer).flatMap((x) =>
    x.members.flatMap((m) => m.papers.map((paper): Row => ({
      key: `${x.id}-${paper.id}`, crewId: x.id, crew: x.name,
      personId: m.personId, name: m.name, paper }))))
    .sort((a, c) => order[a.paper.state] - order[c.paper.state] ||
      a.paper.expiresOn.localeCompare(c.paper.expiresOn));
  const is = (st: PaperState) => (r: Row): boolean =>
    r.paper.state === st;
  return (
    <FilterList<Row> title="Crew papers"
      lede={"The papers on file for the people in the crews, with their " +
        "end dates. Book a renewal as a task for HR; close it when the " +
        "renewed paper is on file."}
      rows={rows} rowKey={(r) => r.key}
      searchText={(r) => `${r.name} ${r.crew} ${r.paper.kind}`}
      rowHref={(r) => hrefOf("labour", "crews", r.crewId)}
      avatar={(r) => ({ id: r.personId, name: r.name })}
      segments={[
        { id: "all", label: "All", match: () => true },
        { id: "ended", label: PAPER_WORD.expired, match: is("expired") },
        { id: "ending", label: PAPER_WORD.ending, match: is("ending") },
        { id: "valid", label: PAPER_WORD.valid, match: is("valid") },
      ]}
      columns={[
        { key: "person", label: "Person", render: (r) => (
          <span>{r.name}<small>{r.crew}</small></span>) },
        { key: "paper", label: "Paper", render: (r) => r.paper.kind },
        { key: "end", label: "Ends on", render: (r) =>
          formatDate(r.paper.expiresOn, "en") },
        { key: "state", label: "State", render: (r) => (
          <span><StatusPill tone={TONE[r.paper.state]}>
            {PAPER_WORD[r.paper.state]}</StatusPill>{" "}
          <small>{daysWord(r.paper.daysLeft)}</small></span>) },
        { key: "renew", label: "Renewal", render: (r) =>
          r.paper.state === "valid" ? "" : r.paper.taskId !== null
            ? "Booked as a task" : "Not booked" },
      ]}
      rowActions={(r) => r.paper.state === "valid"
        || r.paper.taskId !== null ? null : (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => act.book([{ ...r.paper, name: r.name }],
            "Renewal booked as a task.")}>Book the renewal</button>)}
      pdf={(shown) => papersDoc(shown, today)}
      empty="No papers are on file for the people in the crews." />
  );
}
