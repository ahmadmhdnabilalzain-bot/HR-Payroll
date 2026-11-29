import { viewerOf } from "../desk/ctx";
import { hrefOf } from "../demo/route";
import type { Fact, ItemModel, Resolver } from "../item/types";
import { crewsFor, daysWord, mayOpenCrews, mayOpenTrades,
  PAPER_WORD, papersWord, tradeRow, type Crew, type Src, type TradeRow }
  from "./model";

/**
 * Labour records as item pages (`#/item/labour/crew.<id>` and
 * `#/item/labour/trade.<id>`). The seat rule is applied here: a seat
 * that may not open the page, a module that is off and a record that
 * does not exist all read as "missing", so a typed link tells a
 * stranger nothing. The page names people, so IT never reaches it.
 */
export const labourItem: Resolver = (c, id) => {
  const dot = id.indexOf(".");
  if (dot <= 0) return null;
  const kind = id.slice(0, dot);
  const ref = id.slice(dot + 1);
  const v = viewerOf(c.d, c.s);
  const src: Src = { d: c.d, s: c.s };
  if (kind === "crew" && mayOpenCrews(v)) {
    const x = crewsFor(src, v).find((y) => y.id === ref);
    return x === undefined ? null : crewItem(x, v.me, c.d.people.asOf);
  }
  if (kind === "trade" && mayOpenTrades(v)) {
    const r = tradeRow(src, ref);
    return r === undefined ? null : tradeItem(r);
  }
  return null;
};

function crewItem(x: Crew, me: string, today: string): ItemModel {
  const facts: Fact[] = x.members.flatMap((m) => m.papers
    .filter((p) => p.state !== "valid").map((p) => ({
      label: `${p.kind}: ${m.name}`,
      value: `${PAPER_WORD[p.state]}. ${daysWord(p.daysLeft)}`,
      iso: p.expiresOn })));
  return { type: "labour", id: `crew.${x.id}`, label: "Site crew",
    title: `${x.name}, ${x.site}`,
    what: `${String(x.members.length)} people in the crew. ` +
      `${x.needing === 0 ? "No paper is ended or ending."
        : `${papersWord(x.needing)} ended or ending, ` +
          `${String(x.toBook.length)} not yet booked for renewal.`}`,
    why: "A crew is the company's own grouping of the people on a site. " +
      "The papers are the end dates the company holds for each person; " +
      "nothing here checks a paper with an authority.",
    since: { iso: today, word: "As of" },
    state: x.toBook.length === 0 ? "done" : "open",
    stateWord: x.toBook.length === 0 ? "Nothing waiting to be booked"
      : "Renewals waiting to be booked",
    personId: null, involves: [me], ownerKey: null, ownerId: null,
    how: x.toBook.length === 0 ? [] : [
      "Open the crew and check the papers shown ended or ending.",
      "Book the renewals as tasks, one for each paper.",
      "Close each task when the renewed paper is on file."],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("labour", "crews", x.id),
      label: "Open the crew" },
    pay: false, facts };
}

function tradeItem(r: TradeRow): ItemModel {
  const one = r.people.length === 1;
  return { type: "labour", id: `trade.${r.trade.id}`, label: "Trade",
    title: r.trade.name,
    what: r.people.length === 0 ? `Nobody is entered for ${
      r.trade.name.toLowerCase()}.`
      : `${String(r.people.length)} ${one ? "person" : "people"} entered ` +
        `for ${r.trade.name.toLowerCase()}.`,
    why: r.trade.note + " A trade is the company's own label for the " +
      "work a person does on site. It carries no pay and no grade.",
    since: null, state: one ? "open" : "done",
    stateWord: one ? "One person only" : r.people.length === 0
      ? "Nobody entered" : "More than one person",
    personId: null, involves: [], ownerKey: null, ownerId: null,
    how: one ? ["Only one person is entered for this trade. If the " +
      "work needs cover, set the trade for a second person on the " +
      "Trades page."] : [],
    fix: { kind: "steps" }, fixTitle: "What to do",
    record: { href: hrefOf("labour", "trades"),
      label: "Open the trades" },
    pay: false, facts: r.people.map((p) => ({ label: p.name,
      value: p.crew })) };
}
